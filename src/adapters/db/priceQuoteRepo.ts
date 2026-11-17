import { sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { IsoDate } from "@/core/domain/dates";
import type { CropInfo, PriceQuote, PriceQuoteRepo, VillageQuote } from "@/core/ports/priceQuoteRepo";
import { rowsOf } from "./rows";
import type { Db } from "./types";

const rowSchema = z.object({
  crop_id: z.coerce.number(),
  crop_slug: z.string(),
  crop_name_hi: z.string(),
  unit_display: z.enum(["kg", "quintal"]),
  market_slug: z.string().nullable(),
  market_name_hi: z.string().nullable(),
  market_spoken_name_hi: z.string().nullable(),
  market_name_en: z.string().nullable(),
  road_km: z.coerce.number().nullable(),
  price_date: z.union([z.string(), z.date()]).nullable(),
  min_paise: z.coerce.number().nullable(),
  max_paise: z.coerce.number().nullable(),
  modal_paise: z.coerce.number().nullable(),
  source: z.enum(["agmarknet", "field_report"]).nullable(),
});

const villageRowSchema = rowSchema.extend({
  as_of: z.union([z.string(), z.date()]),
  village_id: z.coerce.number(),
});

const isoDate = (v: string | Date) => (typeof v === "string" ? v.slice(0, 10) : v.toISOString().slice(0, 10));

const SELECT_COLUMNS = sql`
  c.id as crop_id, c.slug as crop_slug, c.name_hi as crop_name_hi, c.unit_display,
  q.market_slug, q.market_name_hi, q.market_spoken_name_hi, q.market_name_en, q.road_km, q.price_date::text as price_date,
  q.min_paise, q.max_paise, q.modal_paise, q.source`;

/**
 * The price to tell for crop `c` in one village (see the port), shared by both lookups so they
 * cannot drift. Freshest first (D45): the newest price from any market linked to the village, the nearest market
 * on a tie, the feed before a field report on the same day. `asOf` is the latest date a price may
 * carry (the day the farmer asks), so a sentence spoken ahead for tomorrow picks what tomorrow would.
 */
function bestQuote(villageId: SQL, asOf: SQL): SQL {
  return sql`
    select m.slug as market_slug, m.name_hi as market_name_hi, m.spoken_name_hi as market_spoken_name_hi,
           m.name_en as market_name_en,
           md.road_km, p.price_date,
           p.min_paise_per_qtl as min_paise, p.max_paise_per_qtl as max_paise,
           p.modal_paise_per_qtl as modal_paise, p.source
    from prices p
    join market_distances md on md.market_id = p.market_id and md.village_id = ${villageId}
    join markets m on m.id = p.market_id
    where p.crop_id = c.id and p.price_date <= ${asOf}
    order by p.price_date desc, md.road_km asc, (p.source = 'agmarknet') desc
    limit 1`;
}

function toCrop(r: z.infer<typeof rowSchema>): CropInfo {
  return { id: r.crop_id, slug: r.crop_slug, nameHi: r.crop_name_hi, unitDisplay: r.unit_display };
}

function toQuote(r: z.infer<typeof rowSchema>): PriceQuote | null {
  const hasQuote =
    r.market_slug && r.market_name_hi && r.market_spoken_name_hi && r.market_name_en && r.road_km !== null && r.price_date && r.min_paise && r.max_paise && r.modal_paise && r.source;
  return hasQuote
    ? {
        market: { slug: r.market_slug!, nameHi: r.market_name_hi!, spokenNameHi: r.market_spoken_name_hi!, nameEn: r.market_name_en! },
        roadKm: r.road_km!,
        priceDate: isoDate(r.price_date!),
        minPaisePerQtl: r.min_paise!,
        maxPaisePerQtl: r.max_paise!,
        modalPaisePerQtl: r.modal_paise!,
        source: r.source!,
      }
    : null;
}

export class DrizzlePriceQuoteRepo implements PriceQuoteRepo {
  constructor(private readonly db: Db) {}

  /** One statement: the crop, with a lateral join to the price to tell. */
  latestForVillage(cropSlug: string, villageId: number | null, asOf: IsoDate) {
    return this.latestFor(cropSlug, sql`${villageId}`, asOf);
  }

  /** One statement: as above, the village's id looked up from its slug inside the same query. */
  latestForVillageSlug(cropSlug: string, villageSlug: string, asOf: IsoDate) {
    return this.latestFor(cropSlug, sql`(select id from villages where slug = ${villageSlug})`, asOf);
  }

  private async latestFor(cropSlug: string, village: SQL, asOf: IsoDate) {
    const result = await this.db.execute(sql`
      select ${SELECT_COLUMNS}
      from crops c
      left join lateral (${bestQuote(village, sql`${asOf}::date`)}) q on true
      where c.slug = ${cropSlug}
    `);
    const raw = rowsOf(result)[0];
    if (!raw) return null;
    const r = rowSchema.parse(raw);
    return { crop: toCrop(r), quote: toQuote(r) };
  }

  /** One statement: the crop, and per linked market its newest fresh price (distinct on market). */
  /** One statement: the busiest (crop, day) among the village's markets, then its prices. */
  async sameDayPricesForVillageSlug(villageSlug: string, since: IsoDate) {
    const result = await this.db.execute(sql`
      with v as (select id from villages where slug = ${villageSlug}),
      busiest as (
        select p.crop_id, p.price_date, count(*) as markets
        from prices p
        join market_distances md on md.market_id = p.market_id and md.village_id = (select id from v)
        where p.source = 'agmarknet' and p.price_date >= ${since}::date
        group by p.crop_id, p.price_date
        having count(*) >= 2
        order by markets desc, p.price_date desc, p.crop_id
        limit 1
      )
      select c.id as crop_id, c.slug as crop_slug, c.name_hi as crop_name_hi, c.unit_display,
             m.slug as market_slug, m.name_hi as market_name_hi, m.spoken_name_hi as market_spoken_name_hi,
             m.name_en as market_name_en, md.road_km, p.price_date::text as price_date,
             p.min_paise_per_qtl as min_paise, p.max_paise_per_qtl as max_paise,
             p.modal_paise_per_qtl as modal_paise, p.source
      from busiest b
      join crops c on c.id = b.crop_id
      join prices p on p.crop_id = b.crop_id and p.price_date = b.price_date and p.source = 'agmarknet'
      join market_distances md on md.market_id = p.market_id and md.village_id = (select id from v)
      join markets m on m.id = p.market_id
      order by p.modal_paise_per_qtl desc, md.road_km asc, m.slug
    `);
    const rows = rowsOf(result).map((raw) => rowSchema.parse(raw));
    const first = rows[0];
    const quotes = rows.flatMap((r) => toQuote(r) ?? []);
    if (!first || quotes.length < 2) return null;
    return { crop: toCrop(first), priceDate: quotes[0]!.priceDate, quotes };
  }

  /** One statement: every (date, village, crop) with the same lateral join; pairs without a price drop out. */
  async latestForEveryVillage(asOfDates: IsoDate[]): Promise<VillageQuote[]> {
    if (asOfDates.length === 0) return [];
    const dates = sql.join(
      asOfDates.map((d) => sql`(${d}::date)`),
      sql`, `,
    );
    const result = await this.db.execute(sql`
      select f.as_of::text as as_of, v.id as village_id, ${SELECT_COLUMNS}
      from (values ${dates}) as f(as_of)
      cross join villages v
      cross join crops c
      join lateral (${bestQuote(sql`v.id`, sql`f.as_of`)}) q on true
      order by f.as_of, v.id, c.id
    `);
    return rowsOf(result).flatMap((raw) => {
      const r = villageRowSchema.parse(raw);
      const quote = toQuote(r);
      return quote ? [{ asOf: isoDate(r.as_of), villageId: r.village_id, crop: toCrop(r), quote }] : [];
    });
  }
}
