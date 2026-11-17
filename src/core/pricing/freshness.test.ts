import { describe, expect, it } from "vitest";
import type { FirstSeenPrice } from "../ports/priceFreshnessRepo";
import { summariseFreshness } from "./freshness";

const seen = (marketId: number, priceDate: string, firstSeenAt: string): FirstSeenPrice => ({
  marketId,
  market: marketId === 1 ? "Tajpur" : "Bhagwanpur Mandi, Muzaffarpur",
  priceDate,
  firstSeenAt,
});

describe("summariseFreshness", () => {
  // India time is UTC + 5:30: 06:00Z is 11:30 IST, 13:00Z is 18:30 IST, 20:00Z is 01:30 IST next day.
  const rows = [
    seen(2, "2026-11-17", "2026-11-17T06:00:00Z"),
    seen(2, "2026-11-16", "2026-11-16T09:00:00Z"),
    seen(2, "2026-11-15", "2026-11-15T13:00:00Z"),
    seen(1, "2026-11-17", "2026-11-17T20:00:00Z"),
    seen(1, "2026-11-14", "2026-11-17T06:00:00Z"),
  ];

  it("counts each price by how many India-time days after its date it was first seen", () => {
    const s = summariseFreshness(rows);
    expect([s.prices, s.sameDay, s.nextDay, s.later]).toEqual([5, 3, 1, 1]);
  });

  it("gives each market's share and the median time its same-day prices appeared, best market first", () => {
    expect(summariseFreshness(rows).markets).toEqual([
      { marketId: 2, market: "Bhagwanpur Mandi, Muzaffarpur", prices: 3, sameDay: 3, nextDay: 0, later: 0, medianSameDayTime: "14:30" },
      { marketId: 1, market: "Tajpur", prices: 2, sameDay: 0, nextDay: 1, later: 1, medianSameDayTime: null },
    ]);
  });

  it("counts how many same-day prices had been seen by each hour", () => {
    const byHour = Object.fromEntries(summariseFreshness(rows).sameDayByHour.map((h) => [h.hour, h.seen]));
    expect(byHour).toEqual({ 10: 0, 12: 1, 14: 1, 16: 2, 18: 2, 20: 3, 22: 3 });
  });

  it("is empty for no rows", () => {
    expect(summariseFreshness([])).toMatchObject({ prices: 0, sameDay: 0, markets: [] });
  });
});
