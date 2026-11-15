import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { handleTapTurn, type TapTurnDeps } from "@/core/usecases/handleTapTurn";
import { startSession } from "@/core/usecases/startSession";
import { fixedClock } from "../system/clock";
import { cryptoIds } from "../system/ids";
import { DrizzlePriceQuoteRepo } from "./priceQuoteRepo";
import type { QueryCounter } from "./queryCounter";
import { prices, turns } from "./schema";
import { DrizzleSessionRepo } from "./sessionRepo";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";
import { DrizzleTurnRepo } from "./turnRepo";
import type { Db } from "./types";

/** Query budget for one voice or tap turn (docs/12 §4.2). */
const TURN_STATEMENT_BUDGET = 6;

let db: Db;
let counter: QueryCounter;
let close: () => Promise<void>;
let deps: TapTurnDeps;
let sessionId: string;

beforeAll(async () => {
  ({ db, counter, close } = await createTestDb());
  const ids = await insertTestReference(db);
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
  deps = {
    sessions,
    quotes: new DrizzlePriceQuoteRepo(db),
    turns: new DrizzleTurnRepo(db),
    clock: fixedClock("2026-11-15T06:00:00Z"),
    ids: cryptoIds,
    staleAfterDays: 3,
  };
  sessionId = (await startSession({ sessions, ids: cryptoIds, defaultVillageSlug: "village-a" }, { channel: "web", isFirstVisit: true })).id;
});

afterAll(async () => close());

describe("tap turn against Postgres", () => {
  it(`stays within ${TURN_STATEMENT_BUDGET} statements (no N+1)`, async () => {
    const { result, count, statements } = await counter.measure(() =>
      handleTapTurn(deps, { sessionId, clientTurnId: "budget-1", action: "ask_price", payload: { crop: "crop-a" } }),
    );
    expect(result.status).toBe("ok");
    expect(count, statements.join("\n")).toBeLessThanOrEqual(TURN_STATEMENT_BUDGET);
  });

  it("returns the same response for a repeated clientTurnId and stores one turn", async () => {
    const input = { sessionId, clientTurnId: "retry-1", action: "ask_price" as const, payload: { crop: "crop-a" } };
    const first = await handleTapTurn(deps, input);
    const second = await handleTapTurn(deps, input);
    expect(first.status === "ok" && second.status === "ok").toBe(true);
    if (first.status !== "ok" || second.status !== "ok") return;
    expect(second.replayed).toBe(true);
    expect(second.response).toEqual(first.response);
    const stored = await db.select().from(turns);
    expect(stored.filter((t) => t.clientTurnId === "retry-1")).toHaveLength(1);
  });

  it("stores one turn when the same request arrives twice at once", async () => {
    const input = { sessionId, clientTurnId: "race-1", action: "ask_price" as const, payload: { crop: "crop-a" } };
    const [a, b] = await Promise.all([handleTapTurn(deps, input), handleTapTurn(deps, input)]);
    expect(a.status === "ok" && b.status === "ok").toBe(true);
    if (a.status !== "ok" || b.status !== "ok") return;
    expect(a.response.turnId).toBe(b.response.turnId);
    const stored = await db.select().from(turns);
    expect(stored.filter((t) => t.clientTurnId === "race-1")).toHaveLength(1);
  });

  it("answers with the real price, its market, date and source", async () => {
    const r = await handleTapTurn(deps, { sessionId, clientTurnId: "card-1", action: "ask_price", payload: { crop: "crop-a" } });
    expect(r.status === "ok" && r.response.card).toMatchObject({
      kind: "price",
      market: { slug: "market-near" },
      priceDate: "2026-11-14",
      source: "agmarknet",
      pricePaise: 2_000,
    });
  });
});
