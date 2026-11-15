import type { IsoDate } from "@/core/domain/dates";
import type { RawPrice } from "@/core/domain/price";
import type { PriceSource } from "@/core/ports/priceSource";

/** Fake feed for tests: returns the given rows for the asked date and state. */
export class InMemoryPriceSource implements PriceSource {
  constructor(private readonly rows: RawPrice[]) {}

  async fetchDaily(date: IsoDate, state: string): Promise<RawPrice[]> {
    return this.rows.filter((r) => r.arrivalDate === date && r.state.toLowerCase() === state.toLowerCase());
  }
}
