import { sql } from "drizzle-orm";
import { z } from "zod";
import type { IsoDate } from "@/core/domain/dates";
import type { CropInfo, PriceQuote, PriceQuoteRepo } from "@/core/ports/priceQuoteRepo";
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
  road_km: z.coerce.number().nullable(),
  price_date: z.union([z.string(), z.date()]).nullable(),
  min_paise: z.coerce.number().nullable(),
  max_paise: z.coerce.number().nullable(),
  modal_paise: z.coerce.number().nullable(),
  source: z.enum(["agmarknet", "field_report"]).nullable(),
});

const isoDate = (v: string | Date) => (typeof v === "string" ? v.slice(0, 10) : v.toISOString().slice(0, 10));

export class DrizzlePriceQuoteRepo implements PriceQuoteRepo {
  constructor(private readonly db: Db) {}

  /**
   * One statement: the crop, with a lateral join to the price to tell (see the port). Fresh prices
   * sort first, nearest market first among them; stale ones newest first.
   */
  async latestForVillage(cropSlug: string, villageId: number | null, freshSince: IsoDate) {
    const result = await this.db.execute(sql`
      select c.id as crop_id, c.slug as crop_slug, c.name_hi as crop_name_hi, c.unit_display,
             q.market_slug, q.market_name_hi, q.market_spoken_name_hi, q.road_km, q.price_date::text as price_date,
             q.min_paise, q.max_paise, q.modal_paise, q.source
      from crops c
      left join lateral (
        select m.slug as market_slug, m.name_hi as market_name_hi, m.spoken_name_hi as market_spoken_name_hi,
               md.road_km, p.price_date,
               p.min_paise_per_qtl as min_paise, p.max_paise_per_qtl as max_paise,
               p.modal_paise_per_qtl as modal_paise, p.source
        from prices p
        join market_distances md on md.market_id = p.market_id and md.village_id = ${villageId}
        join markets m on m.id = p.market_id
        where p.crop_id = c.id
        order by (p.price_date >= ${freshSince}::date) desc,
                 case when p.price_date >= ${freshSince}::date then md.road_km end asc,
                 p.price_date desc, md.road_km asc, (p.source = 'agmarknet') desc
        limit 1
      ) q on true
      where c.slug = ${cropSlug}
    `);
    const raw = rowsOf(result)[0];
    if (!raw) return null;
    const r = rowSchema.parse(raw);
    const crop: CropInfo = { id: r.crop_id, slug: r.crop_slug, nameHi: r.crop_name_hi, unitDisplay: r.unit_display };
    const hasQuote =
      r.market_slug && r.market_name_hi && r.market_spoken_name_hi && r.road_km !== null && r.price_date && r.min_paise && r.max_paise && r.modal_paise && r.source;
    const quote: PriceQuote | null = hasQuote
      ? {
          market: { slug: r.market_slug!, nameHi: r.market_name_hi!, spokenNameHi: r.market_spoken_name_hi! },
          roadKm: r.road_km!,
          priceDate: isoDate(r.price_date!),
          minPaisePerQtl: r.min_paise!,
          maxPaisePerQtl: r.max_paise!,
          modalPaisePerQtl: r.modal_paise!,
          source: r.source!,
        }
      : null;
    return { crop, quote };
  }
}
