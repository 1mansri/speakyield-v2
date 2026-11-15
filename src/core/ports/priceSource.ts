import type { IsoDate } from "../domain/dates";
import type { RawPrice } from "../domain/price";

/** The mandi price feed. Used by the daily job only, never during a farmer's turn (D6). */
export interface PriceSource {
  /** Every row the feed holds for that date and state. Throws if the feed cannot be read. */
  fetchDaily(date: IsoDate, state: string): Promise<RawPrice[]>;
}
