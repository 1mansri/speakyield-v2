import type { PriceRow } from "@/core/domain/price";
import type { FeedReference, FeedReferenceRepo } from "@/core/ports/feedReferenceRepo";
import type { FirstSeenPrice, PriceFreshnessRepo } from "@/core/ports/priceFreshnessRepo";
import type { PriceWriter } from "@/core/ports/priceWriter";
import type { Snapshottable } from "./inMemoryUnitOfWork";

const keyOf = (r: PriceRow) => [r.cropId, r.marketId, r.priceDate, r.source].join("|");

/** Fake price table keyed like the real unique constraint. */
export class InMemoryPriceStore implements PriceWriter, PriceFreshnessRepo, Snapshottable {
  private rows = new Map<string, PriceRow>();
  private firstSeen = new Map<string, string>();

  /** `marketNames` stands in for the markets table, for the freshness report. */
  constructor(private readonly marketNames: Record<number, string> = {}) {}

  async upsertMany(rows: PriceRow[]): Promise<number> {
    for (const r of rows) {
      this.rows.set(keyOf(r), { ...r });
      if (!this.firstSeen.has(keyOf(r))) this.firstSeen.set(keyOf(r), r.fetchedAt);
    }
    return rows.length;
  }

  async feedPricesFirstSeenSince(since: string): Promise<FirstSeenPrice[]> {
    return this.all()
      .filter((r) => r.source === "agmarknet" && r.priceDate >= since)
      .map((r) => ({ marketId: r.marketId, market: this.marketNames[r.marketId] ?? String(r.marketId), priceDate: r.priceDate, firstSeenAt: this.firstSeen.get(keyOf(r))! }))
      .sort((a, b) => a.priceDate.localeCompare(b.priceDate) || a.marketId - b.marketId);
  }

  all(): PriceRow[] {
    return [...this.rows.values()];
  }

  snapshot(): () => void {
    const saved = new Map(this.rows);
    const savedSeen = new Map(this.firstSeen);
    return () => {
      this.rows = saved;
      this.firstSeen = savedSeen;
    };
  }
}

export class InMemoryFeedReferenceRepo implements FeedReferenceRepo {
  constructor(private readonly reference: FeedReference) {}

  async feedReference(): Promise<FeedReference> {
    return structuredClone(this.reference);
  }
}
