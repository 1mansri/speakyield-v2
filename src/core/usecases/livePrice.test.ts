import { describe, expect, it } from "vitest";
import type { PriceQuote, PriceQuoteRepo } from "../ports/priceQuoteRepo";
import { livePrice } from "./livePrice";
import { CROPS, PRICE } from "./testing/turnFakes";

const NOW = new Date("2026-11-16T06:00:00Z"); // 16 Nov in India

function repo(quote: PriceQuote | null, asked: string[] = []): PriceQuoteRepo {
  return {
    latestForVillage: async () => null,
    latestForEveryVillage: async () => [],
    latestPerMarketForVillageSlug: async () => null,
    latestForVillageSlug: async (crop, village, freshSince) => {
      asked.push(`${crop}|${village}|${freshSince}`);
      const c = CROPS.find((x) => x.slug === crop);
      return c ? { crop: c, quote } : null;
    },
  };
}

const deps = (q: PriceQuoteRepo) => ({ quotes: q, clock: { now: () => NOW }, staleAfterDays: 3 });

describe("live price for the landing page", () => {
  it("asks once for the crop in the village, counting freshness from today in India", async () => {
    const asked: string[] = [];
    await livePrice(deps(repo(PRICE, asked)), { cropSlug: "parwal", villageSlug: "malti" });
    expect(asked).toEqual(["parwal|malti|2026-11-13"]);
  });

  it("returns the farmer app's own price card, with the market's English name and today's date", async () => {
    const r = await livePrice(deps(repo(PRICE)), { cropSlug: "parwal", villageSlug: "malti" });
    expect(r).toMatchObject({
      kind: "price",
      marketNameEn: "Samastipur",
      today: "2026-11-16",
      card: { kind: "price", priceText: "20", unitHi: "किलो", priceDate: "2026-11-14", source: "agmarknet", stale: false },
    });
  });

  it("keeps the card in its v1 shape (no English name inside it)", async () => {
    const r = await livePrice(deps(repo(PRICE)), { cropSlug: "parwal", villageSlug: "malti" });
    expect(r.kind === "price" && r.card.market).toEqual({ slug: "samastipur", nameHi: "समस्तीपुर", spokenNameHi: "समस्तीपुर" });
  });

  it("says plainly when no real price exists, and never shows a sample", async () => {
    const r = await livePrice(deps(repo(null)), { cropSlug: "parwal", villageSlug: "malti" });
    expect(r).toEqual({ kind: "no_price", card: { kind: "no_price", crop: { slug: "parwal", nameHi: "परवल" } }, today: "2026-11-16" });
  });

  it("marks an old price as old", async () => {
    const r = await livePrice(deps(repo({ ...PRICE, priceDate: "2026-11-02" })), { cropSlug: "parwal", villageSlug: "malti" });
    expect(r).toMatchObject({ kind: "price", card: { stale: true, ageDays: 14 } });
  });

  it("reports an unknown crop", async () => {
    expect(await livePrice(deps(repo(PRICE)), { cropSlug: "mango", villageSlug: "malti" })).toEqual({ kind: "unknown_crop" });
  });
});
