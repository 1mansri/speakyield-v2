import { addDays, istDate, type IsoDate } from "../domain/dates";
import type { Clock } from "../ports/clock";
import type { FeedReferenceRepo } from "../ports/feedReferenceRepo";
import type { Logger } from "../ports/logger";
import type { PriceSource } from "../ports/priceSource";
import type { PriceWriter } from "../ports/priceWriter";
import { feedRowsToPrices } from "../pricing/feedRows";

export interface RefreshPricesDeps {
  source: PriceSource;
  reference: FeedReferenceRepo;
  writer: PriceWriter;
  clock: Clock;
  logger: Logger;
  state: string;
  /** How many days back to read, today included (late reports arrive the next day). */
  days: number;
  /** Most dates read from the feed at once; the feed is rate-limited, which matters for a backfill. */
  concurrency: number;
}

export interface RefreshSummary {
  dates: IsoDate[];
  fetched: number;
  matched: number;
  unmatched: number;
  invalid: number;
  upserted: number;
  failedDates: IsoDate[];
}

export class PriceRefreshIncomplete extends Error {
  constructor(readonly summary: RefreshSummary) {
    super(`Price feed could not be read for ${summary.failedDates.join(", ")}`);
  }
}

/**
 * Copies the mandi feed into our prices table (D6). Safe to repeat: the write is one upsert.
 * The feed is read before any write, so no transaction is open during a vendor call.
 * Dates that were read are written even if another date failed; the use case then throws
 * so the job is retried.
 */
export async function refreshPrices(deps: RefreshPricesDeps): Promise<RefreshSummary> {
  const today = istDate(deps.clock.now());
  const dates = Array.from({ length: deps.days }, (_, i) => addDays(today, -i));

  const reference = await deps.reference.feedReference();

  const results = await settleLimited(dates, deps.concurrency, (date) => deps.source.fetchDaily(date, deps.state));
  const failedDates = dates.filter((_, i) => results[i]!.status === "rejected");
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      deps.logger.warn("price feed read failed", { date: dates[i], error: String(r.reason) });
    }
  });
  const raw = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));

  const match = feedRowsToPrices(raw, reference, deps.clock.now().toISOString());
  const upserted = match.rows.length > 0 ? await deps.writer.upsertMany(match.rows) : 0;

  const summary: RefreshSummary = {
    dates,
    fetched: raw.length,
    matched: match.rows.length,
    unmatched: match.unmatched,
    invalid: match.invalid,
    upserted,
    failedDates,
  };
  deps.logger.info("prices refreshed", { ...summary });
  if (failedDates.length > 0) throw new PriceRefreshIncomplete(summary);
  return summary;
}

/** Promise.allSettled over `items`, with at most `limit` calls in flight; results keep input order. */
async function settleLimited<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = { status: "fulfilled", value: await fn(items[i]!) };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return results;
}
