import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { handleTapTurn, type TapTurnDeps } from "@/core/usecases/handleTapTurn";
import { handleVoiceTurn, type VoiceTurnDeps } from "@/core/usecases/handleVoiceTurn";
import { startSession } from "@/core/usecases/startSession";
import { InMemoryAudioStore } from "../audio/inMemoryAudioStore";
import { InMemoryStt } from "../stt/inMemoryStt";
import { fixedClock } from "../system/clock";
import { cryptoIds } from "../system/ids";
import { CachedTts } from "../tts/cachedTts";
import { InMemoryTts } from "../tts/inMemoryTts";
import { DrizzleCropCatalog } from "./catalogRepo";
import { CachedCropLexicon, DrizzleCropLexicon } from "./cropLexiconRepo";
import { DrizzleOfferRepo } from "./offerRepo";
import { DrizzlePriceQuoteRepo } from "./priceQuoteRepo";
import type { QueryCounter } from "./queryCounter";
import { cropAliases, prices, sessions as sessionsTable, turns } from "./schema";
import { DrizzleSessionRepo } from "./sessionRepo";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";
import { DrizzleTtsCacheRepo } from "./ttsCacheRepo";
import { DrizzleTurnRepo } from "./turnRepo";
import type { Db } from "./types";
import { eq } from "drizzle-orm";

/**
 * Query budget for one turn (docs/12 §4.2): replay check, session, price or crop list, speech
 * cache lookup and (first time only) its insert, and the one statement that records the turn.
 * A voice turn adds the crop lexicon, which is cached in memory after the first read.
 */
// 7 since B2: the buyers' offers are read beside the mandi price (one more statement, run at the same time).
const TURN_STATEMENT_BUDGET = 7;
const COLD_VOICE_TURN_BUDGET = 8;

let db: Db;
let counter: QueryCounter;
let close: () => Promise<void>;
let tap: TapTurnDeps;
let voice: VoiceTurnDeps;
let stt: InMemoryStt;
let sessionId: string;

const clip = () => ({ bytes: new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 9]), mime: "audio/webm;codecs=opus", durationMs: 2_000, sampleRateHz: null });

beforeAll(async () => {
  ({ db, counter, close } = await createTestDb());
  const ids = await insertTestReference(db);
  await db.insert(cropAliases).values({ cropId: ids.cropA, alias: "अ फ़सल", script: "devanagari" });
  await db.insert(prices).values({
    cropId: ids.cropA,
    marketId: ids.near,
    priceDate: "2026-11-14",
    minPaisePerQtl: 180_000,
    maxPaisePerQtl: 220_000,
    modalPaisePerQtl: 200_000,
    source: "agmarknet",
    sourceRef: "test",
    fetchedAt: new Date(),
  });
  const sessions = new DrizzleSessionRepo(db);
  tap = {
    sessions,
    quotes: new DrizzlePriceQuoteRepo(db),
    offers: new DrizzleOfferRepo(db),
    catalog: new DrizzleCropCatalog(db),
    turns: new DrizzleTurnRepo(db),
    speech: new CachedTts(new InMemoryTts(), new InMemoryAudioStore(), new DrizzleTtsCacheRepo(db)),
    clock: fixedClock("2026-11-15T06:00:00Z"),
    ids: cryptoIds,
    staleAfterDays: 3,
  };
  stt = new InMemoryStt();
  voice = { ...tap, stt, lexicon: new CachedCropLexicon(new DrizzleCropLexicon(db), 60_000), languageCode: "hi-IN" };
  sessionId = (await startSession({ sessions, ids: cryptoIds, defaultVillageSlug: "village-a" }, { channel: "web", isFirstVisit: true })).id;
});

afterAll(async () => close());

describe("tap turn against Postgres", () => {
  it(`stays within ${TURN_STATEMENT_BUDGET} statements, speech synthesised and cached included (no N+1)`, async () => {
    const { result, count, statements } = await counter.measure(() =>
      handleTapTurn(tap, { sessionId, clientTurnId: "budget-1", action: "ask_price", payload: { crop: "crop-a" } }),
    );
    expect(result.status).toBe("ok");
    expect(count, statements.join("\n")).toBeLessThanOrEqual(TURN_STATEMENT_BUDGET);
  });

  it("returns the same response for a repeated clientTurnId and stores one turn", async () => {
    const input = { sessionId, clientTurnId: "retry-1", action: "ask_price" as const, payload: { crop: "crop-a" } };
    const first = await handleTapTurn(tap, input);
    const second = await handleTapTurn(tap, input);
    expect(first.status === "ok" && second.status === "ok").toBe(true);
    if (first.status !== "ok" || second.status !== "ok") return;
    expect(second.replayed).toBe(true);
    expect(second.response).toEqual(first.response);
    const stored = await db.select().from(turns);
    expect(stored.filter((t) => t.clientTurnId === "retry-1")).toHaveLength(1);
  });

  it("stores one turn when the same request arrives twice at once", async () => {
    const input = { sessionId, clientTurnId: "race-1", action: "ask_price" as const, payload: { crop: "crop-a" } };
    const [a, b] = await Promise.all([handleTapTurn(tap, input), handleTapTurn(tap, input)]);
    expect(a.status === "ok" && b.status === "ok").toBe(true);
    if (a.status !== "ok" || b.status !== "ok") return;
    expect(a.response.turnId).toBe(b.response.turnId);
    const stored = await db.select().from(turns);
    expect(stored.filter((t) => t.clientTurnId === "race-1")).toHaveLength(1);
  });

  it("answers with the real price, its market, date and source, and keeps the trace in the database only", async () => {
    const r = await handleTapTurn(tap, { sessionId, clientTurnId: "card-1", action: "ask_price", payload: { crop: "crop-a" } });
    expect(r.status === "ok" && r.response.card).toMatchObject({ kind: "price", market: { slug: "market-near" }, priceDate: "2026-11-14", source: "agmarknet", pricePaise: 2_000 });
    expect(r.status === "ok" && "trace" in r.response).toBe(false);
    const [row] = await db.select({ trace: turns.trace, response: turns.response }).from(turns).where(eq(turns.clientTurnId, "card-1"));
    expect(row?.trace.map((s) => s.step)).toContain("price lookup");
    expect(row?.response).not.toHaveProperty("trace");
  });
});

describe("voice turn against Postgres", () => {
  it(`stays within ${COLD_VOICE_TURN_BUDGET} statements on a cold lexicon and ${TURN_STATEMENT_BUDGET} once it is cached`, async () => {
    stt.say("आज अ फ़सल का भाव क्या है");
    const cold = await counter.measure(() => handleVoiceTurn(voice, { sessionId, clientTurnId: "voice-1", clip: clip() }));
    expect(cold.result.status).toBe("ok");
    expect(cold.count, cold.statements.join("\n")).toBeLessThanOrEqual(COLD_VOICE_TURN_BUDGET);

    stt.say("आज अ फ़सल का भाव क्या है");
    const warm = await counter.measure(() => handleVoiceTurn(voice, { sessionId, clientTurnId: "voice-2", clip: clip() }));
    expect(warm.count, warm.statements.join("\n")).toBeLessThanOrEqual(TURN_STATEMENT_BUDGET);
  });

  it("records transcript, rule understanding and the dialogue state", async () => {
    stt.say("आज का भाव बताइए");
    const r = await handleVoiceTurn(voice, { sessionId, clientTurnId: "voice-3", clip: clip() });
    expect(r.status === "ok" && r.response.card).toMatchObject({ kind: "choose_crop", reason: "need_crop" });
    const [row] = await db.select().from(turns).where(eq(turns.clientTurnId, "voice-3"));
    expect(row).toMatchObject({ input: "voice", transcript: "आज का भाव बताइए", understoodBy: "rule", sttVendor: "in-memory" });
    const [session] = await db.select({ state: sessionsTable.state }).from(sessionsTable).where(eq(sessionsTable.id, sessionId));
    expect(session?.state).toMatchObject({ kind: "NEED_CROP", for: "ASK_PRICE" });
  });
});
