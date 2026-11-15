import { describe, expect, it } from "vitest";
import { netInHand, type NetInput, type TransportRate } from "./netInHand";
import { rankOptions } from "./rankOptions";

const rupees = (paise: number) => paise / 100;

/**
 * The deck's worked example (sheet 08, "illustrative inputs only"): 10 quintals of maize.
 * The slide states each line's price, transport and fee; the inputs below reproduce them:
 * transport at ₹2 per quintal per km with no base and no free distance (30 km mandi → ₹600;
 * the FPO's ₹400 corresponds to 20 km), mandi fee 2% (₹430 of ₹21,500), FPO fee 1% (₹220).
 */
const deckRate: TransportRate = { basePaise: 0, paisePerQtlKm: 200, freeKm: 0 };
const tenQuintals = 1_000;

const villageTrader: NetInput = { modalPaisePerQtl: 195_000, quantityKg: tenQuintals, roadKm: 0, kind: "village_trader", feeBps: 0, transport: deckRate };
const mandi: NetInput = { modalPaisePerQtl: 215_000, quantityKg: tenQuintals, roadKm: 30, kind: "mandi", feeBps: 200, transport: deckRate };
const fpo: NetInput = { modalPaisePerQtl: 220_000, quantityKg: tenQuintals, roadKm: 20, kind: "fpo", feeBps: 100, transport: deckRate };

describe("netInHand reproduces the deck's worked example", () => {
  it.each([
    ["village trader", villageTrader, { gross: 19_500, transport: 0, fees: 0, net: 19_500 }],
    ["mandi, 30 km", mandi, { gross: 21_500, transport: 600, fees: 430, net: 20_470 }],
    ["FPO pooled sale", fpo, { gross: 22_000, transport: 400, fees: 220, net: 21_380 }],
  ])("%s", (_label, input, expected) => {
    const r = netInHand(input);
    expect({
      gross: rupees(r.grossPaise),
      transport: rupees(r.transportPaise),
      fees: rupees(r.feesPaise),
      net: rupees(r.netPaise),
    }).toEqual(expected);
  });

  it("ranks the FPO first, then the mandi, then the village trader, ₹1,880 apart end to end", () => {
    const ranked = rankOptions([
      { ...villageTrader, market: "village trader" },
      { ...mandi, market: "mandi" },
      { ...fpo, market: "fpo" },
    ]);
    expect(ranked.map((o) => o.market)).toEqual(["fpo", "mandi", "village trader"]);
    expect(rupees(ranked[0]!.netPaise - ranked[2]!.netPaise)).toBe(1_880);
  });
});

describe("netInHand", () => {
  const rate: TransportRate = { basePaise: 5_000, paisePerQtlKm: 150, freeKm: 5 };
  const base: NetInput = { modalPaisePerQtl: 200_000, quantityKg: 500, roadKm: 12, kind: "mandi", feeBps: 100, transport: rate };

  it.each([
    ["charges only the distance beyond the free kilometres", { roadKm: 12 }, 5_000 + 7 * 5 * 150],
    ["charges only the base inside the free distance", { roadKm: 3 }, 5_000],
    ["charges no transport to a village trader at the door", { kind: "village_trader" as const }, 0],
    ["scales with part quintals (250 kg)", { quantityKg: 250, roadKm: 15 }, 5_000 + 10 * 2.5 * 150],
  ])("%s", (_label, overrides, transportPaise) => {
    expect(netInHand({ ...base, ...overrides }).transportPaise).toBe(transportPaise);
  });

  it("works per kg for vegetables: 5 quintals of parwal at ₹20/kg", () => {
    const r = netInHand({ ...base, modalPaisePerQtl: 200_000, quantityKg: 500 });
    expect(r.grossPaise).toBe(1_000_000); // ₹10,000
  });

  it("subtracts wastage only when a value is given", () => {
    expect(netInHand(base).wastagePaise).toBe(0);
    const withWastage = netInHand({ ...base, wastageBps: 300 });
    expect(withWastage.wastagePaise).toBe(30_000);
    expect(withWastage.netPaise).toBe(netInHand(base).netPaise - 30_000);
  });

  it("returns whole paise for awkward quantities", () => {
    const r = netInHand({ ...base, modalPaisePerQtl: 199_999, quantityKg: 333, feeBps: 175 });
    for (const v of Object.values(r)) expect(Number.isInteger(v)).toBe(true);
    expect(r.netPaise).toBe(r.grossPaise - r.transportPaise - r.feesPaise - r.wastagePaise);
  });

  it("can be negative when transport eats the sale, and says so honestly", () => {
    const r = netInHand({ ...base, quantityKg: 10, modalPaisePerQtl: 1_000, roadKm: 100 });
    expect(r.netPaise).toBeLessThan(0);
  });

  it("rejects a zero quantity or price", () => {
    expect(() => netInHand({ ...base, quantityKg: 0 })).toThrow(RangeError);
    expect(() => netInHand({ ...base, modalPaisePerQtl: 0 })).toThrow(RangeError);
  });
});

describe("rankOptions", () => {
  const rate: TransportRate = { basePaise: 0, paisePerQtlKm: 0, freeKm: 0 };
  const opt = (market: string, roadKm: number, modal: number) => ({
    market,
    roadKm,
    modalPaisePerQtl: modal,
    quantityKg: 100,
    kind: "mandi" as const,
    feeBps: 0,
    transport: rate,
  });

  it("puts the nearer market first when money in hand is equal", () => {
    expect(rankOptions([opt("far", 30, 100_000), opt("near", 8, 100_000)]).map((o) => o.market)).toEqual(["near", "far"]);
  });

  it("returns an empty list for no options", () => {
    expect(rankOptions([])).toEqual([]);
  });
});
