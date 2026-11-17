import { sql } from "drizzle-orm";
import type { PriceRow } from "@/core/domain/price";
import type { PriceWriter } from "@/core/ports/priceWriter";
import { prices } from "./schema";
import type { Db } from "./types";

/**
 * One INSERT … ON CONFLICT DO UPDATE: a retried job cannot double-insert (docs/12 §4.3).
 * A new row's first-seen time is its fetch time; a later read updates the price but never that time (D45).
 */
export class DrizzlePriceWriter implements PriceWriter {
  constructor(private readonly db: Db) {}

  async upsertMany(rows: PriceRow[]): Promise<number> {
    if (rows.length === 0) return 0;
    const written = await this.db
      .insert(prices)
      .values(rows.map((r) => ({ ...r, fetchedAt: new Date(r.fetchedAt), firstSeenAt: new Date(r.fetchedAt) })))
      .onConflictDoUpdate({
        target: [prices.cropId, prices.marketId, prices.priceDate, prices.source],
        set: {
          minPaisePerQtl: sql.raw("excluded.min_paise_per_qtl"),
          maxPaisePerQtl: sql.raw("excluded.max_paise_per_qtl"),
          modalPaisePerQtl: sql.raw("excluded.modal_paise_per_qtl"),
          sourceRef: sql.raw("excluded.source_ref"),
          fetchedAt: sql.raw("excluded.fetched_at"),
        },
      })
      .returning({ id: prices.id });
    return written.length;
  }
}
