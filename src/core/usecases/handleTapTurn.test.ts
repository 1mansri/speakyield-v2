import { describe, expect, it } from "vitest";
import type { PriceQuote, PriceQuoteRepo } from "../ports/priceQuoteRepo";
import type { SessionRecord } from "../ports/sessionRepo";
import type { TurnRecord, TurnRepo } from "../ports/turnRepo";
import { handleTapTurn, type TapTurnDeps } from "./handleTapTurn";

/** Small inline fakes: core tests do not import adapters (layering rule). */
function setup(opts: { quote?: PriceQuote | null; sessions?: SessionRecord[] } = {}) {
  const sessions = new Map((opts.sessions ?? [{ id: "s1", channel: "web" as const, villageId: 1 }]).map((s) => [s.id, s]));
  const recorded: TurnRecord[] = [];
  const turns: TurnRepo = {
    find: async (sid, cid) => recorded.find((t) => t.sessionId === sid && t.clientTurnId === cid)?.response ?? null,
    record: async (t) => {
      if (recorded.some((r) => r.sessionId === t.sessionId && r.clientTurnId === t.clientTurnId)) return false;
      recorded.push(t);
      return true;
    },
  };
  const lookups: string[] = [];
  const quotes: PriceQuoteRepo = {
    latestForVillage: async (slug, _village, freshSince) => {
      lookups.push(freshSince);
      return slug === "parwal"
        ? { crop: { id: 1, slug: "parwal", nameHi: "परवल", unitDisplay: "kg" }, quote: opts.quote === undefined ? null : opts.quote }
        : null;
    },
  };
  let n = 0;
  const deps: TapTurnDeps = {
    sessions: { create: async () => ({ id: "x", channel: "web", villageId: null }), find: async (id) => sessions.get(id) ?? null },
    quotes,
    turns,
    clock: { now: () => new Date("2026-11-15T06:00:00Z") },
    ids: { secureId: () => "secure", uuid: () => `turn-${++n}` },
    staleAfterDays: 3,
  };
  return { deps, recorded, lookups };
}

const price: PriceQuote = {
  market: { slug: "samastipur", nameHi: "समस्तीपुर", spokenNameHi: "समस्तीपुर" },
  roadKm: 12,
  priceDate: "2026-11-14",
  minPaisePerQtl: 150_000,
  maxPaisePerQtl: 250_000,
  modalPaisePerQtl: 200_000,
  source: "agmarknet",
};

const ask = { sessionId: "s1", clientTurnId: "c-1", action: "ask_price" as const, payload: { crop: "parwal" } };

describe("handleTapTurn: ask_price", () => {
  it("answers with the price card and a standalone spoken sentence, and records the turn", async () => {
    const { deps, recorded } = setup({ quote: price });
    const result = await handleTapTurn(deps, ask);
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.response.card).toMatchObject({ kind: "price", market: { slug: "samastipur" }, priceDate: "2026-11-14", source: "agmarknet" });
    expect(result.response.speech.text).toContain("समस्तीपुर मंडी में कल परवल का भाव बीस रुपये किलो");
    expect(recorded).toHaveLength(1);
    expect(recorded[0]).toMatchObject({ input: "tap", outcome: "price", understoodBy: "none" });
  });

  it("keeps the timing trace in the stored turn and out of the farmer's response", async () => {
    const { deps, recorded } = setup({ quote: price });
    const result = await handleTapTurn(deps, ask);
    expect(result.status === "ok" && "trace" in result.response).toBe(false);
    expect(recorded[0]?.trace.map((s) => s.step)).toEqual(["price lookup", "total"]);
    expect(JSON.stringify(recorded[0]?.response)).not.toContain("price lookup");
  });

  it("asks for prices from the last three days as fresh (today 15 Nov → from 12 Nov)", async () => {
    const { deps, lookups } = setup({ quote: price });
    await handleTapTurn(deps, ask);
    expect(lookups).toEqual(["2026-11-12"]);
  });

  it("returns the stored response for a repeated clientTurnId and records nothing new", async () => {
    const { deps, recorded } = setup({ quote: price });
    const first = await handleTapTurn(deps, ask);
    const again = await handleTapTurn(deps, ask);
    expect(again).toMatchObject({ status: "ok", replayed: true });
    if (first.status === "ok" && again.status === "ok") expect(again.response).toEqual(first.response);
    expect(recorded).toHaveLength(1);
  });

  it("says there is no price when no real price exists", async () => {
    const { deps } = setup({ quote: null });
    const result = await handleTapTurn(deps, ask);
    expect(result.status === "ok" && result.response.card.kind).toBe("no_price");
  });

  it("rejects an unknown session without recording a turn", async () => {
    const { deps, recorded } = setup({ quote: price });
    expect(await handleTapTurn(deps, { ...ask, sessionId: "nope" })).toEqual({ status: "no_session" });
    expect(recorded).toHaveLength(0);
  });

  it("rejects an unknown crop", async () => {
    const { deps } = setup({ quote: price });
    expect(await handleTapTurn(deps, { ...ask, payload: { crop: "mango" } })).toEqual({ status: "unknown_crop" });
  });
});
