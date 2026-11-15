import type { PriceRow } from "../domain/price";

export interface PriceWriter {
  /** One idempotent statement: insert, or update the row with the same crop, market, date and source. */
  upsertMany(rows: PriceRow[]): Promise<number>;
}
