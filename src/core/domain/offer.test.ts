import { describe, expect, it } from "vitest";
import { bestOffer, netPaisePerQtl } from "../pricing/offerNet";
import { checkOffer, validUntil, type OfferInput } from "./offer";

const known = { cropIds: new Set([1, 2]), villageIds: new Set([10, 11]) };

const input: OfferInput = {
  cropId: 1,
  pricePaisePerQtl: 240_000,
  deductions: [
    { labelHi: " कमीशन ", kind: "bps", amount: 200 },
    { labelHi: "पल्लेदारी", kind: "paise_per_qtl", amount: 1_000 },
  ],
  minKg: 100,
  maxKg: 5_000,
  pickupVillageIds: [11, 10, 11],
  buyerCollects: false,
  validFor: "2h",
};

describe("checkOffer", () => {
  it("cleans a valid offer: labels trimmed, villages distinct and sorted", () => {
    expect(checkOffer(input, known)).toEqual({
      ok: true,
      value: {
        ...input,
        deductions: [
          { labelHi: "कमीशन", kind: "bps", amount: 200 },
          { labelHi: "पल्लेदारी", kind: "paise_per_qtl", amount: 1_000 },
        ],
        pickupVillageIds: [10, 11],
      },
    });
  });

  it.each<[string, Partial<OfferInput>, string[]]>([
    ["an unknown crop", { cropId: 9 }, ["cropId"]],
    ["an unknown crop and deductions that take the whole price, both named", { cropId: 9, deductions: [{ labelHi: "कटौती", kind: "bps", amount: 10_000 }] }, ["cropId", "deductions"]],
    ["a price under ₹1 a quintal", { pricePaisePerQtl: 99 }, ["pricePaisePerQtl"]],
    ["a fractional price", { pricePaisePerQtl: 1000.5 }, ["pricePaisePerQtl"]],
    ["a deduction with no label", { deductions: [{ labelHi: "  ", kind: "bps", amount: 100 }] }, ["deductions"]],
    ["a share over 100%", { deductions: [{ labelHi: "कमीशन", kind: "bps", amount: 10_001 }] }, ["deductions"]],
    ["deductions that take the whole price", { deductions: [{ labelHi: "कटौती", kind: "paise_per_qtl", amount: 240_000 }] }, ["deductions"]],
    ["a minimum above the maximum", { minKg: 600, maxKg: 500 }, ["quantity"]],
    ["no villages", { pickupVillageIds: [] }, ["pickupVillageIds"]],
    ["an unknown village", { pickupVillageIds: [10, 99] }, ["pickupVillageIds"]],
    ["an unknown validity", { validFor: "week" }, ["validFor"]],
  ])("refuses %s", (_label, change, fields) => {
    expect(checkOffer({ ...input, ...change }, known)).toEqual({ ok: false, fields });
  });
});

describe("netPaisePerQtl", () => {
  it.each<[string, number, OfferInput["deductions"], number]>([
    ["no deductions", 240_000, [], 240_000],
    ["2% commission and ₹10 a quintal", 240_000, input.deductions, 240_000 - 4_800 - 1_000],
    ["a share rounded to the paisa", 333, [{ labelHi: "क", kind: "bps", amount: 150 }], 333 - 5],
  ])("keeps the right amount with %s", (_label, price, deductions, net) => {
    expect(netPaisePerQtl({ pricePaisePerQtl: price, deductions })).toBe(net);
  });
});

describe("validUntil", () => {
  it.each([
    ["30 minutes in the morning", "2026-11-21T04:00:00.000Z", "30m", "2026-11-21T04:30:00.000Z"],
    ["2 hours in the afternoon", "2026-11-21T08:00:00.000Z", "2h", "2026-11-21T10:00:00.000Z"],
    ["'today' ends at midnight India time", "2026-11-21T08:00:00.000Z", "today", "2026-11-21T18:30:00.000Z"],
    ["2 hours late at night stops at midnight", "2026-11-21T17:45:00.000Z", "2h", "2026-11-21T18:30:00.000Z"],
    ["just after midnight India time, 'today' is the new day", "2026-11-21T18:40:00.000Z", "today", "2026-11-22T18:30:00.000Z"],
  ] as const)("%s", (_label, now, validFor, expected) => {
    expect(validUntil(new Date(now), validFor).toISOString()).toBe(expected);
  });
});

describe("bestOffer", () => {
  const o = (price: number, createdAt: string, deductions: OfferInput["deductions"] = []) => ({ pricePaisePerQtl: price, deductions, createdAt });

  it("picks the most kept after deductions, not the highest price", () => {
    const high = o(250_000, "2026-11-21T05:00:00Z", [{ labelHi: "कमीशन", kind: "bps", amount: 1_000 }]);
    const plain = o(240_000, "2026-11-21T05:00:00Z");
    expect(bestOffer([high, plain])).toBe(plain);
  });

  it("on a tie picks the one set most recently, and gives null for none", () => {
    const older = o(240_000, "2026-11-21T05:00:00Z");
    const newer = o(240_000, "2026-11-21T06:00:00Z");
    expect(bestOffer([older, newer])).toBe(newer);
    expect(bestOffer([])).toBeNull();
  });
});
