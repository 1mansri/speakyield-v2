import { describe, expect, it } from "vitest";
import type { CropInfo, PriceQuote, PriceQuoteRepo } from "../ports/priceQuoteRepo";
import { compareMandis } from "./compareMandis";

const crop: CropInfo = { id: 3, slug: "phool-gobhi", nameHi: "फूलगोभी", unitDisplay: "kg" };
const quote = (slug: string, modal: number, date: string): PriceQuote => ({
  market: { slug, nameHi: slug, spokenNameHi: slug, nameEn: slug },
  roadKm: 10,
  priceDate: date,
  minPaisePerQtl: modal,
  maxPaisePerQtl: modal,
  modalPaisePerQtl: modal,
  source: "agmarknet",
});

function repo(quotes: PriceQuote[] | null, seen: { since?: string } = {}): PriceQuoteRepo {
  return {
    latestForVillage: async () => null,
    latestForVillageSlug: async () => null,
    latestForEveryVillage: async () => [],
    latestPerMarketForVillageSlug: async (_c, _v, since) => {
      seen.since = since;
      return quotes ? { crop, quotes } : null;
    },
  };
}

const clock = { now: () => new Date("2026-11-17T06:00:00Z") };

describe("compareMandis", () => {
  it("gives each mandi's price per kg, rounded as the app shows it, with its date", async () => {
    const seen: { since?: string } = {};
    const r = await compareMandis({ quotes: repo([quote("teghra", 150_000, "2026-11-12"), quote("bhagwanpur", 235_000, "2026-11-15")], seen), clock, windowDays: 7 }, { cropSlug: "phool-gobhi", villageSlug: "malti" });
    expect(seen.since).toBe("2026-11-10");
    expect(r?.mandis.map((m) => [m.market.slug, m.rupees, m.priceText, m.priceDate])).toEqual([
      ["teghra", 15, "15", "2026-11-12"],
      ["bhagwanpur", 24, "24", "2026-11-15"],
    ]);
  });

  it("returns null for an unknown crop and no mandis when none reported", async () => {
    expect(await compareMandis({ quotes: repo(null), clock, windowDays: 7 }, { cropSlug: "mango", villageSlug: "malti" })).toBeNull();
    expect((await compareMandis({ quotes: repo([]), clock, windowDays: 7 }, { cropSlug: "phool-gobhi", villageSlug: "malti" }))?.mandis).toEqual([]);
  });
});
