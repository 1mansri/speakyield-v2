import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crops, markets, prices, sessions, turns } from "./schema";
import { createTestDb } from "./testing/pgliteDb";
import type { Db } from "./types";

let db: Db;
let close: () => Promise<void>;
let cropId: number;
let marketId: number;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  const [crop] = await db
    .insert(crops)
    .values({ slug: "parwal", nameHi: "परवल", nameEn: "Pointed gourd", agmarknetName: "Pointed gourd(Parval)", unitDisplay: "kg" })
    .returning({ id: crops.id });
  const [market] = await db
    .insert(markets)
    .values({ slug: "test-market", nameHi: "जाँच", spokenNameHi: "जाँच", nameEn: "Test", district: "Test", lat: 0, lng: 0, kind: "mandi" })
    .returning({ id: markets.id });
  cropId = crop!.id;
  marketId = market!.id;
});

afterAll(async () => close());

const price = (overrides: Partial<typeof prices.$inferInsert> = {}) => ({
  cropId,
  marketId,
  priceDate: "2026-11-14",
  minPaisePerQtl: 150_000,
  maxPaisePerQtl: 250_000,
  modalPaisePerQtl: 200_000,
  source: "agmarknet" as const,
  sourceRef: "test",
  fetchedAt: new Date(),
  ...overrides,
});

describe("migrations and constraints", () => {
  it("allow one price per crop, market, date and source", async () => {
    await db.insert(prices).values(price());
    await expect(db.insert(prices).values(price())).rejects.toThrow();
    await db.insert(prices).values(price({ source: "field_report" }));
  });

  it("reject a zero or negative price", async () => {
    await expect(db.insert(prices).values(price({ priceDate: "2026-11-13", modalPaisePerQtl: 0 }))).rejects.toThrow();
  });

  it("allow one turn per session and clientTurnId", async () => {
    await db.insert(sessions).values({ id: "s1", isFirstVisit: true });
    const turn = {
      id: "00000000-0000-4000-8000-000000000001",
      sessionId: "s1",
      clientTurnId: "c1",
      input: "tap" as const,
      understoodBy: "none" as const,
      timings: {},
      outcome: "ok",
      response: {
        turnId: "00000000-0000-4000-8000-000000000001",
        screen: "price" as const,
        card: { kind: "no_price" as const, crop: { slug: "parwal", nameHi: "परवल" } },
        speech: { text: "", audioUrl: null },
        nextActions: [],
        trace: [],
      },
    };
    await db.insert(turns).values(turn);
    await expect(db.insert(turns).values({ ...turn, id: "00000000-0000-4000-8000-000000000002" })).rejects.toThrow();
  });

  it("keep a market's fee between 0 and 100 percent", async () => {
    await expect(
      db.insert(markets).values({ slug: "bad", nameHi: "x", spokenNameHi: "x", nameEn: "x", district: "x", lat: 0, lng: 0, kind: "mandi", feeBps: 10_001 }),
    ).rejects.toThrow();
  });
});
