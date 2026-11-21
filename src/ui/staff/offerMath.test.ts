import { describe, expect, it } from "vitest";
import { bpsToPercentText, kgToQuintalsText, percentToBps, perQtlToPerUnitText, perUnitToPerQtl, quintalsToKg, rupeesToPaise } from "./offerMath";

describe("offer form numbers", () => {
  it.each([
    ["24", 2_400],
    ["24.5", 2_450],
    ["₹1,250", 125_000],
    ["0.75", 75],
    ["24.555", null],
    ["abc", null],
    ["", null],
  ])("reads rupees %j as %j paise", (text, paise) => {
    expect(rupeesToPaise(text)).toBe(paise);
  });

  it("turns a price per kilo or per quintal into paise per quintal, and back", () => {
    expect(perUnitToPerQtl("24.5", "kg")).toBe(245_000);
    expect(perUnitToPerQtl("2450", "quintal")).toBe(245_000);
    expect(perQtlToPerUnitText(245_000, "kg")).toBe("24.5");
    expect(perQtlToPerUnitText(245_000, "quintal")).toBe("2450");
  });

  it("reads percentages and quintals, and writes them back", () => {
    expect(percentToBps("1.5")).toBe(150);
    expect(percentToBps("2%")).toBe(200);
    expect(quintalsToKg("5")).toBe(500);
    expect(quintalsToKg("0.5")).toBe(50);
    expect(quintalsToKg("-1")).toBeNull();
    expect(bpsToPercentText(150)).toBe("1.5");
    expect(kgToQuintalsText(550)).toBe("5.5");
  });
});
