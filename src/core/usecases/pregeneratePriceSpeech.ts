import { addDays, istDate, type IsoDate } from "../domain/dates";
import type { Clock } from "../ports/clock";
import type { Logger } from "../ports/logger";
import type { PriceQuoteRepo } from "../ports/priceQuoteRepo";
import type { ReplySpeech } from "../ports/replySpeech";
import { renderPrice } from "../replies/priceReply";
import { settleLimited } from "./settleLimited";

export interface PregeneratePriceSpeechDeps {
  quotes: PriceQuoteRepo;
  /** The caching speech (no turn time limit); null when speech is off, and then nothing is done. */
  speech: ReplySpeech | null;
  clock: Clock;
  logger: Logger;
  staleAfterDays: number;
  /**
   * Days to speak for, today first. The refresh runs in the evening, so tomorrow is included: until
   * the next refresh, tomorrow's farmers hear today's prices as "कल", which is a different sentence.
   */
  days: number;
  /** Sentences synthesised at once. */
  concurrency: number;
}

export interface PriceSpeechSummary {
  dates: IsoDate[];
  sentences: number;
  alreadyStored: number;
  synthesised: number;
  failed: number;
}

export class PriceSpeechIncomplete extends Error {
  constructor(readonly summary: PriceSpeechSummary) {
    super(`${summary.failed} of ${summary.sentences} price sentences could not be spoken`);
  }
}

/**
 * After a price refresh, speaks every price sentence a farmer can be told (each village, each crop
 * with a real price, today and the next days) through the same cache a turn uses, so a farmer's turn
 * finds stored audio instead of waiting for synthesis (docs/05 §6, D17). The sentence comes from the
 * same template and the same lookup as the turn, so the cache key matches exactly.
 * One read; no transaction is open while the vendor is called. Safe to repeat: stored sentences are
 * cache hits. A failed sentence makes the use case throw after the others are stored, so the job retries.
 */
export async function pregeneratePriceSpeech(deps: PregeneratePriceSpeechDeps): Promise<PriceSpeechSummary> {
  const today = istDate(deps.clock.now());
  const dates = Array.from({ length: deps.days }, (_, i) => addDays(today, i));
  const empty: PriceSpeechSummary = { dates, sentences: 0, alreadyStored: 0, synthesised: 0, failed: 0 };
  const speech = deps.speech;
  if (!speech) {
    deps.logger.warn("price speech not pre-generated: speech is off");
    return empty;
  }

  const dateByFreshSince = new Map(dates.map((d) => [addDays(d, -deps.staleAfterDays), d] as const));
  const quotes = await deps.quotes.latestForEveryVillage([...dateByFreshSince.keys()]);
  const texts = [
    ...new Set(
      quotes.map(
        (q) => renderPrice({ crop: q.crop, quote: q.quote, today: dateByFreshSince.get(q.freshSince)!, staleAfterDays: deps.staleAfterDays }).speech,
      ),
    ),
  ];

  const results = await settleLimited(texts, deps.concurrency, (text) => speech.speak(text));
  const summary: PriceSpeechSummary = {
    dates,
    sentences: texts.length,
    alreadyStored: results.filter((r) => r.status === "fulfilled" && r.value.cached).length,
    synthesised: results.filter((r) => r.status === "fulfilled" && !r.value.cached).length,
    failed: results.filter((r) => r.status === "rejected").length,
  };
  results.forEach((r, i) => {
    if (r.status === "rejected") deps.logger.warn("price sentence not spoken", { text: texts[i], error: String(r.reason) });
  });
  deps.logger.info("price speech pre-generated", { ...summary });
  if (summary.failed > 0) throw new PriceSpeechIncomplete(summary);
  return summary;
}
