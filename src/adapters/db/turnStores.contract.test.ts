import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PriceSourceKind } from "@/core/domain/price";
import type { PriceQuoteRepo } from "@/core/ports/priceQuoteRepo";
import type { SessionRepo } from "@/core/ports/sessionRepo";
import type { TurnRecord, TurnRepo } from "@/core/ports/turnRepo";
import { InMemoryPriceQuoteRepo, InMemorySessionRepo, InMemoryTurnRepo, type QuoteCandidate } from "./inMemoryTurnStores";
import { DrizzlePriceQuoteRepo } from "./priceQuoteRepo";
import { prices } from "./schema";
import { DrizzleSessionRepo } from "./sessionRepo";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";
import { DrizzleTurnRepo } from "./turnRepo";

type AddPrice = { crop: "crop-a" | "crop-b"; market: "near" | "far"; date: string; source: PriceSourceKind; modal: number };
type Harness = {
  sessions: SessionRepo;
  turns: TurnRepo;
  quotes: PriceQuoteRepo;
  addPrice(p: AddPrice): Promise<void>;
  village: number;
  otherVillage: number;
  close?: () => Promise<void>;
};

const MARKETS = { near: { slug: "market-near", nameHi: "पास", km: 12 }, far: { slug: "market-far", nameHi: "दूर", km: 40 } };

const harnesses: Record<string, () => Promise<Harness>> = {
  drizzle: async () => {
    const { db, close } = await createTestDb();
    const ids = await insertTestReference(db);
    return {
      sessions: new DrizzleSessionRepo(db),
      turns: new DrizzleTurnRepo(db),
      quotes: new DrizzlePriceQuoteRepo(db),
      addPrice: async (p) => {
        await db.insert(prices).values({
          cropId: p.crop === "crop-a" ? ids.cropA : ids.cropB,
          marketId: p.market === "near" ? ids.near : ids.far,
          priceDate: p.date,
          minPaisePerQtl: p.modal,
          maxPaisePerQtl: p.modal,
          modalPaisePerQtl: p.modal,
          source: p.source,
          sourceRef: "test",
          fetchedAt: new Date(),
        });
      },
      village: ids.village,
      otherVillage: ids.otherVillage,
      close,
    };
  },
  "in-memory": async () => {
    const candidates: QuoteCandidate[] = [];
    return {
      sessions: new InMemorySessionRepo({ "village-a": 1, "village-b": 2 }),
      turns: new InMemoryTurnRepo(),
      quotes: new InMemoryPriceQuoteRepo(
        [
          { id: 1, slug: "crop-a", nameHi: "फ़सल अ", unitDisplay: "kg" },
          { id: 2, slug: "crop-b", nameHi: "फ़सल ब", unitDisplay: "quintal" },
        ],
        candidates,
      ),
      addPrice: async (p) => {
        const m = MARKETS[p.market];
        candidates.push({
          cropSlug: p.crop,
          villageId: 1,
          market: { slug: m.slug, nameHi: m.nameHi },
          roadKm: m.km,
          priceDate: p.date,
          minPaisePerQtl: p.modal,
          maxPaisePerQtl: p.modal,
          modalPaisePerQtl: p.modal,
          source: p.source,
        });
      },
      village: 1,
      otherVillage: 2,
    };
  },
};

for (const [name, make] of Object.entries(harnesses)) {
  describe(`turn stores contract: ${name}`, () => {
    let h: Harness;
    beforeAll(async () => {
      h = await make();
    });
    afterAll(async () => h.close?.());

    describe("sessions", () => {
      it("resolve the village from the link's slug", async () => {
        const s = await h.sessions.create({ id: "sess-1", channel: "web", isFirstVisit: true, villageSlug: "village-b", fallbackVillageSlug: "village-a" });
        expect(s).toEqual({ id: "sess-1", channel: "web", villageId: h.otherVillage });
      });

      it("fall back to the default village for an unknown or missing slug", async () => {
        const a = await h.sessions.create({ id: "sess-2", channel: "web", isFirstVisit: false, villageSlug: "nowhere", fallbackVillageSlug: "village-a" });
        const b = await h.sessions.create({ id: "sess-3", channel: "web", isFirstVisit: false, fallbackVillageSlug: "village-a" });
        expect([a.villageId, b.villageId]).toEqual([h.village, h.village]);
      });

      it("touch returns a known session and null for an unknown one", async () => {
        expect(await h.sessions.touch("sess-1")).toMatchObject({ id: "sess-1" });
        expect(await h.sessions.touch("missing")).toBeNull();
      });
    });

    describe("turns", () => {
      const turn = (clientTurnId: string, turnId: string): TurnRecord => ({
        id: turnId,
        sessionId: "sess-1",
        clientTurnId,
        input: "tap",
        transcript: null,
        intent: { kind: "ASK_PRICE" },
        understoodBy: "none",
        timings: { total: 5 },
        sttVendor: null,
        outcome: "price",
        response: {
          turnId,
          screen: "price",
          card: { kind: "no_price", crop: { slug: "crop-a", nameHi: "फ़सल अ" } },
          speech: { text: "x", audioUrl: null },
          nextActions: [],
          trace: [],
        },
      });

      it("record once per session and clientTurnId, and find the stored response", async () => {
        expect(await h.turns.record(turn("c-1", "00000000-0000-4000-8000-0000000000a1"))).toBe(true);
        expect(await h.turns.record(turn("c-1", "00000000-0000-4000-8000-0000000000a2"))).toBe(false);
        const stored = await h.turns.find("sess-1", "c-1");
        expect(stored?.turnId).toBe("00000000-0000-4000-8000-0000000000a1");
        expect(await h.turns.find("sess-1", "c-unknown")).toBeNull();
      });
    });

    describe("price quotes", () => {
      it("return the crop with no quote when no real price exists, and null for an unknown crop", async () => {
        expect(await h.quotes.latestForVillage("crop-a", h.village)).toMatchObject({ crop: { slug: "crop-a", unitDisplay: "kg" }, quote: null });
        expect(await h.quotes.latestForVillage("mango", h.village)).toBeNull();
      });

      it("return the only price there is", async () => {
        await h.addPrice({ crop: "crop-a", market: "near", date: "2026-11-13", source: "agmarknet", modal: 200_000 });
        const r = await h.quotes.latestForVillage("crop-a", h.village);
        expect(r?.quote).toEqual({
          market: { slug: "market-near", nameHi: "पास" },
          roadKm: 12,
          priceDate: "2026-11-13",
          minPaisePerQtl: 200_000,
          maxPaisePerQtl: 200_000,
          modalPaisePerQtl: 200_000,
          source: "agmarknet",
        });
      });

      it("prefer the fresher price even from a farther market", async () => {
        await h.addPrice({ crop: "crop-a", market: "far", date: "2026-11-14", source: "agmarknet", modal: 210_000 });
        expect((await h.quotes.latestForVillage("crop-a", h.village))?.quote).toMatchObject({ market: { slug: "market-far" }, priceDate: "2026-11-14" });
      });

      it("prefer the nearer market on the same day", async () => {
        await h.addPrice({ crop: "crop-a", market: "near", date: "2026-11-14", source: "field_report", modal: 205_000 });
        expect((await h.quotes.latestForVillage("crop-a", h.village))?.quote).toMatchObject({ market: { slug: "market-near" }, source: "field_report" });
      });

      it("prefer the feed over a field report for the same market and day", async () => {
        await h.addPrice({ crop: "crop-a", market: "near", date: "2026-11-14", source: "agmarknet", modal: 207_000 });
        expect((await h.quotes.latestForVillage("crop-a", h.village))?.quote).toMatchObject({ source: "agmarknet", modalPaisePerQtl: 207_000 });
      });

      it("ignore markets not linked to the village", async () => {
        expect((await h.quotes.latestForVillage("crop-a", h.otherVillage))?.quote).toBeNull();
        expect((await h.quotes.latestForVillage("crop-a", null))?.quote).toBeNull();
      });
    });
  });
}
