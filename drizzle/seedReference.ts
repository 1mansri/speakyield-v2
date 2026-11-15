import { eq, sql } from "drizzle-orm";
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
 * market has moved since). All routing calls happen before any village, market or distance is
 * written; those writes then happen in one transaction, one statement per table.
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

  // Read what is stored, route every pair that is new or whose village or market moved (a public
  // estimate replaced by a team pin), and only then write. Routing is a vendor call, so it happens
  // before the transaction; if it fails part-way, nothing below is written and the next run
  // routes the same pairs again. Stored distances are never deleted before their replacement exists.
  const [storedVillages, storedMarkets, storedPairs] = await Promise.all([
    db.select({ slug: villages.slug, lat: villages.lat, lng: villages.lng }).from(villages),
    db.select({ slug: markets.slug, lat: markets.lat, lng: markets.lng }).from(markets),
    db
      .select({ village: villages.slug, market: markets.slug })
      .from(marketDistances)
      .innerJoin(villages, eq(villages.id, marketDistances.villageId))
      .innerJoin(markets, eq(markets.id, marketDistances.marketId)),
  ]);
  const unchanged = (stored: { slug: string; lat: number; lng: number }[]) => {
    const bySlug = new Map(stored.map((s) => [s.slug, s]));
    return (p: { slug: string; lat: number; lng: number }) => {
      const s = bySlug.get(p.slug);
      return s !== undefined && s.lat === p.lat && s.lng === p.lng;
    };
  };
  const villageUnchanged = unchanged(storedVillages);
  const marketUnchanged = unchanged(storedMarkets);
  const have = new Set(storedPairs.map((p) => `${p.village}|${p.market}`));
  const pending = data.villages.flatMap((v) =>
    data.markets
      .filter((m) => !(villageUnchanged(v) && marketUnchanged(m) && have.has(`${v.slug}|${m.slug}`)))
      .map((m) => ({ v, m })),
  );

  const routed: { village: string; market: string; roadKm: number; computedAt: Date }[] = [];
  for (const { v, m } of pending) {
    const km = await roadKm(v, m);
    routed.push({ village: v.slug, market: m.slug, roadKm: km, computedAt: new Date() });
    routing.log?.(`  ${v.slug} -> ${m.slug}: ${km} km`);
    if (routing.pauseMs > 0) await new Promise((resolve) => setTimeout(resolve, routing.pauseMs));
  }

  const { villageRows, marketRows } = await db.transaction(async (tx) => {
    const villageRows = await tx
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
      .returning({ id: villages.id, slug: villages.slug });

    const marketRows = await tx
      .insert(markets)
      .values(data.markets.map(({ coordinateSource: _s, ...m }) => m))
      .onConflictDoUpdate({
        target: markets.slug,
        set: {
          nameHi: sql.raw("excluded.name_hi"),
          spokenNameHi: sql.raw("excluded.spoken_name_hi"),
          nameEn: sql.raw("excluded.name_en"),
          agmarknetMarket: sql.raw("excluded.agmarknet_market"),
          district: sql.raw("excluded.district"),
          lat: sql.raw("excluded.lat"),
          lng: sql.raw("excluded.lng"),
          kind: sql.raw("excluded.kind"),
          feeBps: sql.raw("excluded.fee_bps"),
        },
      })
      .returning({ id: markets.id, slug: markets.slug });

    await tx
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

    if (routed.length > 0) {
      const villageId = new Map(villageRows.map((v) => [v.slug, v.id]));
      const marketId = new Map(marketRows.map((m) => [m.slug, m.id]));
      await tx
        .insert(marketDistances)
        .values(
          routed.map((r) => ({
            villageId: villageId.get(r.village)!,
            marketId: marketId.get(r.market)!,
            roadKm: r.roadKm,
            computedWith: routing.label,
            computedAt: r.computedAt,
          })),
        )
        .onConflictDoUpdate({
          target: [marketDistances.villageId, marketDistances.marketId],
          set: {
            roadKm: sql.raw("excluded.road_km"),
            computedWith: sql.raw("excluded.computed_with"),
            computedAt: sql.raw("excluded.computed_at"),
          },
        });
    }
    return { villageRows, marketRows };
  });

  return { crops: cropIds.length, villages: villageRows.length, markets: marketRows.length, newDistances: routed.length };
}
