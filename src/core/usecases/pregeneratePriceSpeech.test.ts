import { describe, expect, it } from "vitest";
import type { IsoDate } from "../domain/dates";
import type { Logger } from "../ports/logger";
import type { PriceQuoteRepo } from "../ports/priceQuoteRepo";
import type { ReplySpeech } from "../ports/replySpeech";
import { handleTapTurn } from "./handleTapTurn";
import { PriceSpeechIncomplete, pregeneratePriceSpeech, type PregeneratePriceSpeechDeps } from "./pregeneratePriceSpeech";
import { CROPS, PRICE, setupTurns } from "./testing/turnFakes";

const quiet: Logger = { info: () => {}, warn: () => {}, error: () => {} };
/** The daily refresh: 19:00 in India on 14 Nov. */
const REFRESH_AT = new Date("2026-11-14T13:30:00Z");

function setup(opts: { failOn?: (text: string) => boolean; stored?: string[] } = {}) {
  const asked: IsoDate[][] = [];
  const spoken: string[] = [];
  const stored = new Set(opts.stored ?? []);
  // Parwal has a price in both villages, from the same market (one sentence each day); bhindi has none.
  const quotes: PriceQuoteRepo = {
    latestForVillage: async () => null,
    latestForVillageSlug: async () => null,
    latestPerMarketForVillageSlug: async () => null,
    latestForEveryVillage: async (dates) => {
      asked.push(dates);
      return dates.flatMap((freshSince) => [1, 2].map((villageId) => ({ freshSince, villageId, crop: CROPS[0]!, quote: PRICE })));
    },
  };
  const speech: ReplySpeech = {
    speak: async (text) => {
      if (opts.failOn?.(text)) throw new Error("vendor down");
      spoken.push(text);
      const cached = stored.has(text);
      stored.add(text);
      return { url: `https://audio.test/${spoken.length}.aac`, cached };
    },
  };
  const deps: PregeneratePriceSpeechDeps = {
    quotes,
    speech,
    clock: { now: () => REFRESH_AT },
    logger: quiet,
    staleAfterDays: 3,
    days: 2,
    concurrency: 2,
  };
  return { deps, asked, spoken };
}

describe("pregeneratePriceSpeech", () => {
  it("speaks each distinct price sentence for today and tomorrow, after one read", async () => {
    const { deps, asked, spoken } = setup();
    const summary = await pregeneratePriceSpeech(deps);
    expect(asked).toEqual([["2026-11-11", "2026-11-12"]]);
    expect(summary).toEqual({ dates: ["2026-11-14", "2026-11-15"], sentences: 2, alreadyStored: 0, synthesised: 2, failed: 0 });
    expect(spoken).toHaveLength(2);
    expect(spoken[0]).toContain("समस्तीपुर मंडी में आज परवल का भाव बीस रुपये किलो");
    expect(spoken[1]).toContain("समस्तीपुर मंडी में कल परवल का भाव बीस रुपये किलो");
  });

  it("stores the exact sentence next morning's tap turn asks for", async () => {
    const { deps, spoken } = setup();
    await pregeneratePriceSpeech(deps);
    // setupTurns' clock is 11:30 in India on 15 Nov, before that evening's refresh.
    const turn = setupTurns();
    await handleTapTurn(turn.tap, { sessionId: "s1", clientTurnId: "c-1", action: "ask_price", payload: { crop: "parwal" } });
    expect(turn.spoken).toHaveLength(1);
    expect(spoken).toContain(turn.spoken[0]);
  });

  it("is safe to repeat: sentences already stored are cache hits", async () => {
    const first = setup();
    await pregeneratePriceSpeech(first.deps);
    const again = setup({ stored: first.spoken });
    expect(await pregeneratePriceSpeech(again.deps)).toMatchObject({ alreadyStored: 2, synthesised: 0 });
  });

  it("stores what it can, then throws so the job retries the rest", async () => {
    const { deps, spoken } = setup({ failOn: (t) => t.includes(" आज ") });
    const error = await pregeneratePriceSpeech(deps).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PriceSpeechIncomplete);
    expect((error as PriceSpeechIncomplete).summary).toMatchObject({ sentences: 2, synthesised: 1, failed: 1 });
    expect(spoken).toHaveLength(1);
  });

  it("does nothing when speech is off", async () => {
    const { deps, asked } = setup();
    expect(await pregeneratePriceSpeech({ ...deps, speech: null })).toMatchObject({ sentences: 0 });
    expect(asked).toEqual([]);
  });
});
