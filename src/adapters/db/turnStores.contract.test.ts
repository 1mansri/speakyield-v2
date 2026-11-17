import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PriceSourceKind } from "@/core/domain/price";
import type { PriceQuoteRepo } from "@/core/ports/priceQuoteRepo";
import type { SessionRepo } from "@/core/ports/sessionRepo";
import type { TurnRecord, TurnRepo } from "@/core/ports/turnRepo";
import { InMemoryPriceQuoteRepo, InMemorySessionRepo, InMemoryTurnRepo, type QuoteCandidate } from "./inMemoryTurnStores";
import { DrizzlePriceQuoteRepo } from "./priceQuoteRepo";
import { prices, sessions } from "./schema";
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
  /** Test hooks on the session's last-seen time, in epoch milliseconds. */
  lastSeen(id: string): Promise<number>;
  setLastSeen(id: string, ms: number): Promise<void>;
  village: number;
  otherVillage: number;
  close?: () => Promise<void>;
};

const MARKETS = {
  near: { slug: "market-near", nameHi: "पास", spokenNameHi: "पास वाली", nameEn: "Near", km: 12 },
  far: { slug: "market-far", nameHi: "दूर (ज़िला)", spokenNameHi: "दूर वाली", nameEn: "Far", km: 40 },
};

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
      lastSeen: async (id) => {
        const [row] = await db.select({ at: sessions.lastSeenAt }).from(sessions).where(eq(sessions.id, id));
        return row!.at.getTime();
      },
      setLastSeen: async (id, ms) => {
        await db.update(sessions).set({ lastSeenAt: new Date(ms) }).where(eq(sessions.id, id));
      },
      village: ids.village,
      otherVillage: ids.otherVillage,
      close,
    };
  },
  "in-memory": async () => {
    const candidates: QuoteCandidate[] = [];
    const sessionRepo = new InMemorySessionRepo({ "village-a": 1, "village-b": 2 });
    return {
      sessions: sessionRepo,
      turns: new InMemoryTurnRepo(sessionRepo),
      quotes: new InMemoryPriceQuoteRepo(
        [
          { id: 1, slug: "crop-a", nameHi: "फ़सल अ", unitDisplay: "kg" },
          { id: 2, slug: "crop-b", nameHi: "फ़सल ब", unitDisplay: "quintal" },
        ],
        candidates,
        { "village-a": 1, "village-b": 2 },
      ),
      addPrice: async (p) => {
        const m = MARKETS[p.market];
        candidates.push({
          cropSlug: p.crop,
          villageId: 1,
          market: { slug: m.slug, nameHi: m.nameHi, spokenNameHi: m.spokenNameHi, nameEn: m.nameEn },
          roadKm: m.km,
          priceDate: p.date,
          minPaisePerQtl: p.modal,
          maxPaisePerQtl: p.modal,
          modalPaisePerQtl: p.modal,
          source: p.source,
        });
      },
      lastSeen: async (id) => sessionRepo.rows.get(id)!.lastSeenAt,
      setLastSeen: async (id, ms) => {
        sessionRepo.rows.get(id)!.lastSeenAt = ms;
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
        expect(s).toEqual({ id: "sess-1", channel: "web", villageId: h.otherVillage, state: {} });
      });

      it("fall back to the default village for an unknown or missing slug", async () => {
        const a = await h.sessions.create({ id: "sess-2", channel: "web", isFirstVisit: false, villageSlug: "nowhere", fallbackVillageSlug: "village-a" });
        const b = await h.sessions.create({ id: "sess-3", channel: "web", isFirstVisit: false, fallbackVillageSlug: "village-a" });
        expect([a.villageId, b.villageId]).toEqual([h.village, h.village]);
      });

      it("find returns a known session without marking it seen, and null for an unknown one", async () => {
        await h.setLastSeen("sess-1", Date.UTC(2026, 0, 1));
        expect(await h.sessions.find("sess-1")).toEqual({ id: "sess-1", channel: "web", villageId: h.otherVillage, state: {} });
        expect(await h.lastSeen("sess-1")).toBe(Date.UTC(2026, 0, 1));
        expect(await h.sessions.find("missing")).toBeNull();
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
        },
        trace: [{ step: "total", ms: 5 }],
        sessionState: { kind: "IDLE", lastCrop: "crop-a", misses: 0 },
      });

      it("record once per session and clientTurnId, and find the stored response", async () => {
        expect(await h.turns.record(turn("c-1", "00000000-0000-4000-8000-0000000000a1"))).toBe(true);
        expect(await h.turns.record(turn("c-1", "00000000-0000-4000-8000-0000000000a2"))).toBe(false);
        const stored = await h.turns.find("sess-1", "c-1");
        expect(stored?.turnId).toBe("00000000-0000-4000-8000-0000000000a1");
        expect(await h.turns.find("sess-1", "c-unknown")).toBeNull();
      });

      it("mark the session seen in the same write, and not at all for a repeated clientTurnId", async () => {
        const old = Date.UTC(2026, 0, 1);
        await h.setLastSeen("sess-1", old);
        expect(await h.turns.record(turn("c-2", "00000000-0000-4000-8000-0000000000b1"))).toBe(true);
        expect(await h.lastSeen("sess-1")).toBeGreaterThan(old);

        await h.setLastSeen("sess-1", old);
        expect(await h.turns.record(turn("c-2", "00000000-0000-4000-8000-0000000000b2"))).toBe(false);
        expect(await h.lastSeen("sess-1")).toBe(old);
      });

      it("save the dialogue state on the session with the turn, and not for a repeated clientTurnId", async () => {
        expect((await h.sessions.find("sess-1"))?.state).toEqual({ kind: "IDLE", lastCrop: "crop-a", misses: 0 });
        const again = { ...turn("c-2", "00000000-0000-4000-8000-0000000000b3"), sessionState: { kind: "NEED_CROP", for: "ASK_PRICE", misses: 0 } };
        expect(await h.turns.record(again)).toBe(false);
        expect((await h.sessions.find("sess-1"))?.state).toEqual({ kind: "IDLE", lastCrop: "crop-a", misses: 0 });
      });
    });

    describe("price quotes", () => {
      // The farmer asks on 15 Nov. Freshest first (D45): the newest price from any linked market.
      const TODAY = "2026-11-15";
      const WEEK = "2026-11-09";

      it("return the crop with no quote when no real price exists, and null for an unknown crop", async () => {
        expect(await h.quotes.latestForVillage("crop-a", h.village, TODAY)).toMatchObject({ crop: { slug: "crop-a", unitDisplay: "kg" }, quote: null });
        expect(await h.quotes.latestForVillage("mango", h.village, TODAY)).toBeNull();
      });

      it("return the only price there is, with the market's written, spoken and English names", async () => {
        await h.addPrice({ crop: "crop-a", market: "near", date: "2026-11-13", source: "agmarknet", modal: 200_000 });
        const r = await h.quotes.latestForVillage("crop-a", h.village, TODAY);
        expect(r?.quote).toEqual({
          market: { slug: "market-near", nameHi: "पास", spokenNameHi: "पास वाली", nameEn: "Near" },
          roadKm: 12,
          priceDate: "2026-11-13",
          minPaisePerQtl: 200_000,
          maxPaisePerQtl: 200_000,
          modalPaisePerQtl: 200_000,
          source: "agmarknet",
        });
      });

      it("prefer a newer price from a farther market over an older one from the nearest", async () => {
        await h.addPrice({ crop: "crop-a", market: "far", date: "2026-11-14", source: "agmarknet", modal: 210_000 });
        expect((await h.quotes.latestForVillage("crop-a", h.village, TODAY))?.quote).toMatchObject({ market: { slug: "market-far" }, priceDate: "2026-11-14" });
      });

      it("never give a price dated after the day asked about", async () => {
        expect((await h.quotes.latestForVillage("crop-a", h.village, "2026-11-13"))?.quote).toMatchObject({ market: { slug: "market-near" }, priceDate: "2026-11-13" });
        expect((await h.quotes.latestForVillage("crop-a", h.village, "2026-11-12"))?.quote).toBeNull();
      });

      it("among prices of the same day, prefer the nearer market", async () => {
        await h.addPrice({ crop: "crop-a", market: "near", date: "2026-11-14", source: "field_report", modal: 205_000 });
        expect((await h.quotes.latestForVillage("crop-a", h.village, TODAY))?.quote).toMatchObject({ market: { slug: "market-near" }, source: "field_report" });
      });

      it("prefer the feed over a field report from the same market on the same day", async () => {
        await h.addPrice({ crop: "crop-a", market: "near", date: "2026-11-14", source: "agmarknet", modal: 207_000 });
        expect((await h.quotes.latestForVillage("crop-a", h.village, TODAY))?.quote).toMatchObject({ market: { slug: "market-near" }, priceDate: "2026-11-14", source: "agmarknet", modalPaisePerQtl: 207_000 });
      });

      it("give the same answer for a village named by its slug, and no quote for an unknown slug", async () => {
        const byId = await h.quotes.latestForVillage("crop-a", h.village, TODAY);
        expect(byId?.quote).not.toBeNull();
        expect(await h.quotes.latestForVillageSlug("crop-a", "village-a", TODAY)).toEqual(byId);
        expect((await h.quotes.latestForVillageSlug("crop-a", "nowhere", TODAY))?.quote).toBeNull();
        expect(await h.quotes.latestForVillageSlug("mango", "village-a", TODAY)).toBeNull();
      });

      it("ignore markets not linked to the village", async () => {
        expect((await h.quotes.latestForVillage("crop-a", h.otherVillage, TODAY))?.quote).toBeNull();
        expect((await h.quotes.latestForVillage("crop-a", null, TODAY))?.quote).toBeNull();
      });

      it("compare the markets that reported one crop on the same day: the busiest day, the newest on a tie, feed prices only, highest first", async () => {
        await h.addPrice({ crop: "crop-a", market: "far", date: "2026-11-15", source: "agmarknet", modal: 212_000 });
        // 14 Nov: near and far in the feed (near's field report is left out); 13 and 15 Nov: one market each.
        const r = await h.quotes.sameDayPricesForVillageSlug("village-a", WEEK);
        expect(r?.crop.slug).toBe("crop-a");
        expect(r?.priceDate).toBe("2026-11-14");
        expect(r?.quotes.map((q) => [q.market.slug, q.priceDate, q.source, q.modalPaisePerQtl])).toEqual([
          ["market-far", "2026-11-14", "agmarknet", 210_000],
          ["market-near", "2026-11-14", "agmarknet", 207_000],
        ]);
        expect(await h.quotes.sameDayPricesForVillageSlug("village-a", "2026-11-15")).toBeNull();
        expect(await h.quotes.sameDayPricesForVillageSlug("nowhere", WEEK)).toBeNull();

        await h.addPrice({ crop: "crop-a", market: "near", date: "2026-11-15", source: "agmarknet", modal: 215_000 });
        expect(await h.quotes.sameDayPricesForVillageSlug("village-a", WEEK)).toMatchObject({
          priceDate: "2026-11-15",
          quotes: [{ market: { slug: "market-near" }, modalPaisePerQtl: 215_000 }, { market: { slug: "market-far" }, modalPaisePerQtl: 212_000 }],
        });
      });

      it("list, for every village and crop with a price, the same quote as the single lookup", async () => {
        const EARLIER = "2026-11-14";
        const all = await h.quotes.latestForEveryVillage([TODAY, EARLIER]);
        // crop-b has no price and the other village no linked market, so only one pair per date.
        expect(all.map((q) => [q.asOf, q.villageId, q.crop.slug])).toEqual([
          [EARLIER, h.village, "crop-a"],
          [TODAY, h.village, "crop-a"],
        ]);
        for (const q of all) {
          expect(q.quote).toEqual((await h.quotes.latestForVillage("crop-a", h.village, q.asOf))?.quote);
        }
        expect(all.map((q) => q.quote.priceDate)).toEqual(["2026-11-14", "2026-11-15"]);
        expect(await h.quotes.latestForEveryVillage([])).toEqual([]);
      });
    });
  });
}
