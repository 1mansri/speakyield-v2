import type { IsoDate } from "../domain/dates";

export interface FirstSeenPrice {
  marketId: number;
  /** The market's English name, for the report. */
  market: string;
  priceDate: IsoDate;
  /** ISO instant at which our feed reader first saw this price. */
  firstSeenAt: string;
}

export interface PriceFreshnessRepo {
  /** One statement: every feed price dated `since` or later, with when it was first seen (D45). */
  feedPricesFirstSeenSince(since: IsoDate): Promise<FirstSeenPrice[]>;
}
