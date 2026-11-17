import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PriceRow } from "@/core/domain/price";
import type { FeedReferenceRepo } from "@/core/ports/feedReferenceRepo";
import type { PriceFreshnessRepo } from "@/core/ports/priceFreshnessRepo";
import type { PriceWriter } from "@/core/ports/priceWriter";
import { DrizzleFeedReferenceRepo } from "./feedReferenceRepo";
import { InMemoryFeedReferenceRepo, InMemoryPriceStore } from "./inMemoryPriceStore";
import { DrizzlePriceFreshnessRepo } from "./priceFreshnessRepo";
import { DrizzlePriceWriter } from "./priceWriter";
import { prices } from "./schema";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";

type Harness = {
  writer: PriceWriter;
  freshness: PriceFreshnessRepo;
  reference: FeedReferenceRepo;
  stored(): Promise<PriceRow[]>;
  ids: { cropA: number; cropB: number; near: number; far: number };
  statements?: () => number;
  close?: () => Promise<void>;
};

const harnesses: Record<string, () => Promise<Harness>> = {
  drizzle: async () => {
    const { db, counter, close } = await createTestDb();
    const ids = await insertTestReference(db);
    counter.reset();
    return {
      writer: new DrizzlePriceWriter(db),
      freshness: new DrizzlePriceFreshnessRepo(db),
      reference: new DrizzleFeedReferenceRepo(db),
      stored: async () =>
        (await db.select().from(prices)).map((r) => ({
          cropId: r.cropId,
          marketId: r.marketId,
          priceDate: r.priceDate,
          minPaisePerQtl: r.minPaisePerQtl,
          maxPaisePerQtl: r.maxPaisePerQtl,
          modalPaisePerQtl: r.modalPaisePerQtl,
          source: r.source,
          sourceRef: r.sourceRef,
          fetchedAt: r.fetchedAt.toISOString(),
        })),
      ids,
      statements: () => counter.count,
      close,
    };
  },
  "in-memory": async () => {
    const ids = { cropA: 1, cropB: 2, near: 10, far: 11 };
    const store = new InMemoryPriceStore({ [ids.near]: "Near", [ids.far]: "Far" });
    return {
      writer: store,
      freshness: store,
      reference: new InMemoryFeedReferenceRepo({
        crops: [
          { id: 1, agmarknetName: "Feed Crop A" },
          { id: 2, agmarknetName: "Feed Crop B" },
        ],
        markets: [
          { id: 10, district: "D1", agmarknetMarket: "Feed Near" },
          { id: 11, district: "D2", agmarknetMarket: "Feed Far" },
        ],
      }),
      stored: async () => store.all(),
      ids,
    };
  },
};

for (const [name, make] of Object.entries(harnesses)) {
  describe(`price writer and feed reference contract: ${name}`, () => {
    let h: Harness;
    const row = (overrides: Partial<PriceRow> = {}): PriceRow => ({
      cropId: h.ids.cropA,
      marketId: h.ids.near,
      priceDate: "2026-11-14",
      minPaisePerQtl: 100_000,
      maxPaisePerQtl: 200_000,
      modalPaisePerQtl: 150_000,
      source: "agmarknet",
      sourceRef: "feed",
      fetchedAt: "2026-11-15T13:30:00.000Z",
      ...overrides,
    });

    beforeAll(async () => {
      h = await make();
    });
    afterAll(async () => h.close?.());

    it("lists our crops and only the markets that appear in the feed", async () => {
      const ref = await h.reference.feedReference();
      expect(ref.crops.map((c) => c.agmarknetName)).toEqual(["Feed Crop A", "Feed Crop B"]);
      expect(ref.markets.map((m) => m.agmarknetMarket)).toEqual(["Feed Near", "Feed Far"]);
    });

    it("inserts new prices", async () => {
      expect(await h.writer.upsertMany([row(), row({ marketId: h.ids.far })])).toBe(2);
      expect(await h.stored()).toHaveLength(2);
    });

    it("is safe to repeat: the same rows again change nothing", async () => {
      await h.writer.upsertMany([row(), row({ marketId: h.ids.far })]);
      expect(await h.stored()).toHaveLength(2);
    });

    it("updates a corrected price for the same crop, market, date and source", async () => {
      await h.writer.upsertMany([row({ modalPaisePerQtl: 160_000, fetchedAt: "2026-11-15T14:00:00.000Z" })]);
      const stored = (await h.stored()).find((r) => r.marketId === h.ids.near)!;
      expect(stored.modalPaisePerQtl).toBe(160_000);
      expect(stored.fetchedAt).toBe("2026-11-15T14:00:00.000Z");
    });

    it("keeps a field report beside the feed price for the same day", async () => {
      await h.writer.upsertMany([row({ source: "field_report", sourceRef: "team" })]);
      expect(await h.stored()).toHaveLength(3);
    });

    it("keeps the time a feed price was first seen when a later read corrects it, and lists only feed prices", async () => {
      // "inserts new prices" first saw both 14 Nov rows at 13:30; "updates a corrected price" read the near one again at 14:00.
      expect(await h.freshness.feedPricesFirstSeenSince("2026-11-14")).toEqual([
        { marketId: h.ids.near, market: "Near", priceDate: "2026-11-14", firstSeenAt: "2026-11-15T13:30:00.000Z" },
        { marketId: h.ids.far, market: "Far", priceDate: "2026-11-14", firstSeenAt: "2026-11-15T13:30:00.000Z" },
      ]);
      expect(await h.freshness.feedPricesFirstSeenSince("2026-11-15")).toEqual([]);
    });

    if (name === "drizzle") {
      it("writes any number of rows in one statement", async () => {
        const before = h.statements!();
        const many = ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04"].map((d) => row({ priceDate: d }));
        await h.writer.upsertMany(many);
        expect(h.statements!() - before).toBe(1);
      });
    }
  });
}
