import { and, inArray, sql } from "drizzle-orm";
import { cropAliases, crops, marketDistances, markets, transportRates, villages } from "../src/adapters/db/schema";
import type { Db } from "../src/adapters/db/types";

type Alias = { alias: string; script: "devanagari" | "latin" };
type Point = { lat: number; lng: number };

export type ReferenceData = {
  crops: (typeof crops.$inferInsert & { aliases: Alias[] })[];
  villages: (typeof villages.$inferInsert & { coordinateSource: string })[];
  markets: (typeof markets.$inferInsert & { coordinateSource: string })[];
  transportRate: typeof transportRates.$inferInsert;
};

export type RoadKm = (from: Point, to: Point) => Promise<number>;

/**
 * Loads reference data (docs/04). Rows are upserted by slug, so it is safe to run again;
 * road distances are computed only for village–market pairs not stored yet (or whose village or
 * market has moved since), all routing
 * calls happen before the single distance insert, and one statement writes each table.
 */
export async function seedReference(
  db: Db,
  data: ReferenceData,
  roadKm: RoadKm,
  routing: { label: string; pauseMs: number; log?: (line: string) => void },
) {
  const cropIds = await db
    .insert(crops)
    .values(data.crops.map(({ aliases: _aliases, ...c }) => c))
    .onConflictDoUpdate({
      target: crops.slug,
      set: {
        nameHi: sql.raw("excluded.name_hi"),
        nameEn: sql.raw("excluded.name_en"),
        agmarknetName: sql.raw("excluded.agmarknet_name"),
        unitDisplay: sql.raw("excluded.unit_display"),
      },
    })
    .returning({ id: crops.id, slug: crops.slug });
  const cropIdBySlug = new Map(cropIds.map((c) => [c.slug, c.id]));

  const aliasRows = data.crops.flatMap((c) => c.aliases.map((a) => ({ cropId: cropIdBySlug.get(c.slug)!, alias: a.alias, script: a.script })));
  if (aliasRows.length > 0) await db.insert(cropAliases).values(aliasRows).onConflictDoNothing();

  // A village or market whose coordinates changed (an approximate point replaced by a team pin)
  // loses its stored distances, so they are routed again below. One statement.
  const moved = (rows: { slug: string; lat: number; lng: number }[]) =>
    sql.join(
      rows.map((r) => sql`(${r.slug}, ${r.lat}::float8, ${r.lng}::float8)`),
      sql`, `,
    );
  const noRows = sql`(null::text, null::float8, null::float8)`;
  await db.execute(sql`
    delete from ${marketDistances}
    where ${marketDistances.villageId} in (
        select v.id from ${villages} v join (values ${data.villages.length ? moved(data.villages) : noRows}) n(slug, lat, lng)
          on v.slug = n.slug where v.lat <> n.lat or v.lng <> n.lng)
       or ${marketDistances.marketId} in (
        select m.id from ${markets} m join (values ${data.markets.length ? moved(data.markets) : noRows}) n(slug, lat, lng)
          on m.slug = n.slug where m.lat <> n.lat or m.lng <> n.lng)`);

  const villageRows = await db
    .insert(villages)
    .values(data.villages.map(({ coordinateSource: _s, ...v }) => v))
    .onConflictDoUpdate({
      target: villages.slug,
      set: {
        nameHi: sql.raw("excluded.name_hi"),
        block: sql.raw("excluded.block"),
        district: sql.raw("excluded.district"),
        lat: sql.raw("excluded.lat"),
        lng: sql.raw("excluded.lng"),
      },
    })
    .returning({ id: villages.id, slug: villages.slug, lat: villages.lat, lng: villages.lng });

  const marketRows = await db
    .insert(markets)
    .values(data.markets.map(({ coordinateSource: _s, ...m }) => m))
    .onConflictDoUpdate({
      target: markets.slug,
      set: {
        nameHi: sql.raw("excluded.name_hi"),
        nameEn: sql.raw("excluded.name_en"),
        agmarknetMarket: sql.raw("excluded.agmarknet_market"),
        district: sql.raw("excluded.district"),
        lat: sql.raw("excluded.lat"),
        lng: sql.raw("excluded.lng"),
        kind: sql.raw("excluded.kind"),
        feeBps: sql.raw("excluded.fee_bps"),
      },
    })
    .returning({ id: markets.id, slug: markets.slug, lat: markets.lat, lng: markets.lng });

  await db
    .insert(transportRates)
    .values(data.transportRate)
    .onConflictDoUpdate({
      target: transportRates.active,
      targetWhere: sql`${transportRates.active}`,
      set: {
        label: sql.raw("excluded.label"),
        basePaise: sql.raw("excluded.base_paise"),
        paisePerQtlKm: sql.raw("excluded.paise_per_qtl_km"),
        freeKm: sql.raw("excluded.free_km"),
        basis: sql.raw("excluded.basis"),
      },
    });

  const existing = await db
    .select({ villageId: marketDistances.villageId, marketId: marketDistances.marketId })
    .from(marketDistances)
    .where(
      and(
        inArray(marketDistances.villageId, villageRows.map((v) => v.id)),
        inArray(marketDistances.marketId, marketRows.map((m) => m.id)),
      ),
    );
  const have = new Set(existing.map((e) => `${e.villageId}:${e.marketId}`));
  const pending = villageRows.flatMap((v) => marketRows.filter((m) => !have.has(`${v.id}:${m.id}`)).map((m) => ({ v, m })));

  const computed: (typeof marketDistances.$inferInsert)[] = [];
  for (const { v, m } of pending) {
    const km = await roadKm(v, m);
    computed.push({ villageId: v.id, marketId: m.id, roadKm: km, computedWith: routing.label, computedAt: new Date() });
    routing.log?.(`  ${v.slug} -> ${m.slug}: ${km} km`);
    if (routing.pauseMs > 0) await new Promise((resolve) => setTimeout(resolve, routing.pauseMs));
  }
  if (computed.length > 0) await db.insert(marketDistances).values(computed).onConflictDoNothing();

  return { crops: cropIds.length, villages: villageRows.length, markets: marketRows.length, newDistances: computed.length };
}
