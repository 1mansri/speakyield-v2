import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cropAliases, crops, marketDistances, markets, transportRates } from "../src/adapters/db/schema";
import { createTestDb } from "../src/adapters/db/testing/pgliteDb";
import type { Db } from "../src/adapters/db/types";
import { CROPS, TRANSPORT_RATE } from "./reference-data";
import { seedReference, type ReferenceData } from "./seedReference";

// Test-only villages and markets: placeholders that never reach the real database.
const data = (): ReferenceData => ({
  crops: CROPS,
  villages: [
    { slug: "test-village-1", nameHi: "क", block: "B", district: "D", lat: 25.8, lng: 85.8, coordinateSource: "test" },
    { slug: "test-village-2", nameHi: "ख", block: "B", district: "D", lat: 25.9, lng: 85.9, coordinateSource: "test" },
  ],
  markets: [
    { slug: "test-market-1", nameHi: "ग", spokenNameHi: "ग", nameEn: "G", agmarknetMarket: "G", district: "D", lat: 25.85, lng: 85.85, kind: "mandi", coordinateSource: "test" },
  ],
  transportRate: TRANSPORT_RATE,
});

let db: Db;
let close: () => Promise<void>;
let routed: number;
const roadKm = async () => {
  routed += 1;
  return 12.3;
};

beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(async () => close());

describe("seedReference", () => {
  it("loads the seven crops with aliases, the villages, markets, one transport rate and every distance", async () => {
    routed = 0;
    const result = await seedReference(db, data(), roadKm, { label: "test router", pauseMs: 0 });
    expect(result).toEqual({ crops: 7, villages: 2, markets: 1, newDistances: 2 });
    expect((await db.select().from(crops)).map((c) => c.slug)).toEqual(["parwal", "bhindi", "phool-gobhi", "kheera", "mirch", "aloo", "makka"]);
    expect((await db.select().from(cropAliases)).length).toBeGreaterThan(20);
    expect(await db.select().from(transportRates)).toHaveLength(1);
    expect((await db.select().from(marketDistances)).map((d) => d.roadKm)).toEqual([12.3, 12.3]);
  });

  it("is safe to run again: no duplicates, and no routing call for pairs already stored", async () => {
    routed = 0;
    const result = await seedReference(db, data(), roadKm, { label: "test router", pauseMs: 0 });
    expect(result.newDistances).toBe(0);
    expect(routed).toBe(0);
    expect(await db.select().from(crops)).toHaveLength(7);
    expect(await db.select().from(transportRates)).toHaveLength(1);
  });

  it("routes only the new pair when a market is added", async () => {
    routed = 0;
    const more = data();
    more.markets.push({ slug: "test-market-2", nameHi: "घ", spokenNameHi: "घ", nameEn: "H", agmarknetMarket: "H", district: "D", lat: 25.7, lng: 85.7, kind: "mandi", coordinateSource: "test" });
    const result = await seedReference(db, more, roadKm, { label: "test router", pauseMs: 0 });
    expect(result.newDistances).toBe(2);
    expect(routed).toBe(2);
  });

  it("routes a market again when its coordinates change, and only that market", async () => {
    const pinned = data();
    pinned.markets.push({ slug: "test-market-2", nameHi: "घ", spokenNameHi: "घ", nameEn: "H", agmarknetMarket: "H", district: "D", lat: 25.71, lng: 85.7, kind: "mandi", coordinateSource: "test pin" });
    routed = 0;
    const result = await seedReference(db, pinned, async () => {
      routed += 1;
      return 9.9;
    }, { label: "test router", pauseMs: 0 });
    expect(result.newDistances).toBe(2);
    expect(routed).toBe(2);
    const rows = await db.select().from(marketDistances);
    expect(rows).toHaveLength(4);
    expect(rows.filter((r) => r.roadKm === 9.9)).toHaveLength(2);
  });

  it("writes nothing when routing fails part-way, so the next run routes the moved market again", async () => {
    const before = await db.select().from(marketDistances);
    const moved = data();
    moved.markets.push({ slug: "test-market-2", nameHi: "घ", spokenNameHi: "घ", nameEn: "H", agmarknetMarket: "H", district: "D", lat: 25.72, lng: 85.7, kind: "mandi", coordinateSource: "second pin" });
    let calls = 0;
    const failing = async () => {
      calls += 1;
      if (calls === 2) throw new Error("routing server timed out");
      return 7.7;
    };
    await expect(seedReference(db, moved, failing, { label: "test router", pauseMs: 0 })).rejects.toThrow("routing server timed out");
    expect(await db.select().from(marketDistances)).toEqual(before);
    expect((await db.select().from(markets)).find((m) => m.slug === "test-market-2")?.lat).toBe(25.71);

    routed = 0;
    const retry = await seedReference(db, moved, roadKm, { label: "test router", pauseMs: 0 });
    expect(retry.newDistances).toBe(2);
    expect(routed).toBe(2);
    expect((await db.select().from(markets)).find((m) => m.slug === "test-market-2")?.lat).toBe(25.72);
  });
});
