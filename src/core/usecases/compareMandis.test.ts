import { describe, expect, it } from "vitest";
import type { CropInfo, PriceQuote, PriceQuoteRepo } from "../ports/priceQuoteRepo";
import { compareMandis } from "./compareMandis";

const crop: CropInfo = { id: 3, slug: "phool-gobhi", nameHi: "फूलगोभी", unitDisplay: "kg" };
const quote = (slug: string, modal: number): PriceQuote => ({
  market: { slug, nameHi: slug, spokenNameHi: slug, nameEn: slug },
  roadKm: 10,
  priceDate: "2026-11-12",
  minPaisePerQtl: modal,
  maxPaisePerQtl: modal,
  modalPaisePerQtl: modal,
  source: "agmarknet",
});

function repo(quotes: PriceQuote[] | null, seen: { since?: string; village?: string } = {}): PriceQuoteRepo {
  return {
    latestForVillage: async () => null,
    latestForVillageSlug: async () => null,
    latestForEveryVillage: async () => [],
    sameDayPricesForVillageSlug: async (village, since) => {
      seen.since = since;
      seen.village = village;
      return quotes ? { crop, priceDate: "2026-11-12", quotes } : null;
    },
  };
}

const clock = { now: () => new Date("2026-11-17T06:00:00Z") };

describe("compareMandis", () => {
  it("gives each mandi's price that day per kg, rounded as the app shows it, looking back over the window", async () => {
    const seen: { since?: string; village?: string } = {};
    const r = await compareMandis({ quotes: repo([quote("bhagwanpur", 260_000), quote("teghra", 150_000)], seen), clock, windowDays: 14 }, { villageSlug: "malti" });
    expect(seen).toEqual({ since: "2026-11-03", village: "malti" });
    expect(r?.crop.slug).toBe("phool-gobhi");
    expect(r?.priceDate).toBe("2026-11-12");
    expect(r?.mandis.map((m) => [m.market.slug, m.rupees, m.priceText])).toEqual([
      ["bhagwanpur", 26, "26"],
      ["teghra", 15, "15"],
    ]);
  });

  it("returns null when no two mandis reported the same crop on one day", async () => {
    expect(await compareMandis({ quotes: repo(null), clock, windowDays: 14 }, { villageSlug: "malti" })).toBeNull();
  });
});
