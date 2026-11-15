import type { PriceRow } from "@/core/domain/price";
import type { FeedReference, FeedReferenceRepo } from "@/core/ports/feedReferenceRepo";
import type { PriceWriter } from "@/core/ports/priceWriter";
import type { Snapshottable } from "./inMemoryUnitOfWork";

const keyOf = (r: PriceRow) => [r.cropId, r.marketId, r.priceDate, r.source].join("|");

/** Fake price table keyed like the real unique constraint. */
export class InMemoryPriceStore implements PriceWriter, Snapshottable {
  private rows = new Map<string, PriceRow>();

  async upsertMany(rows: PriceRow[]): Promise<number> {
    for (const r of rows) this.rows.set(keyOf(r), { ...r });
    return rows.length;
  }

  all(): PriceRow[] {
    return [...this.rows.values()];
  }

  snapshot(): () => void {
    const saved = new Map(this.rows);
    return () => {
      this.rows = saved;
    };
  }
}

export class InMemoryFeedReferenceRepo implements FeedReferenceRepo {
  constructor(private readonly reference: FeedReference) {}

  async feedReference(): Promise<FeedReference> {
    return structuredClone(this.reference);
  }
}
