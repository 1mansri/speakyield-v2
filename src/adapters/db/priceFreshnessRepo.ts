import { and, asc, eq, gte } from "drizzle-orm";
import type { IsoDate } from "@/core/domain/dates";
import type { FirstSeenPrice, PriceFreshnessRepo } from "@/core/ports/priceFreshnessRepo";
import { markets, prices } from "./schema";
import type { Db } from "./types";

/** Feed prices with the time we first saw them, for `pnpm prices:freshness` (D45). One statement. */
export class DrizzlePriceFreshnessRepo implements PriceFreshnessRepo {
  constructor(private readonly db: Db) {}

  async feedPricesFirstSeenSince(since: IsoDate): Promise<FirstSeenPrice[]> {
    const rows = await this.db
      .select({ marketId: prices.marketId, market: markets.nameEn, priceDate: prices.priceDate, firstSeenAt: prices.firstSeenAt })
      .from(prices)
      .innerJoin(markets, eq(markets.id, prices.marketId))
      .where(and(eq(prices.source, "agmarknet"), gte(prices.priceDate, since)))
      .orderBy(asc(prices.priceDate), asc(prices.marketId));
    return rows.map((r) => ({ ...r, firstSeenAt: r.firstSeenAt.toISOString() }));
  }
}
