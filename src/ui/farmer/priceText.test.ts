import { describe, expect, it } from "vitest";
import { priceLines, rupees } from "./priceText";

describe("the price card's two units", () => {
  it.each([
    { unit: "kg", unitHi: "किलो", priceText: "24", modalPaisePerQtl: 240_000, main: "24", other: "₹2,400 क्विंटल" },
    { unit: "kg", unitHi: "किलो", priceText: "21", modalPaisePerQtl: 208_300, main: "21", other: "₹2,083 क्विंटल" },
    { unit: "quintal", unitHi: "क्विंटल", priceText: "2250", modalPaisePerQtl: 225_000, main: "2,250", other: "₹22.5 किलो" },
    { unit: "quintal", unitHi: "क्विंटल", priceText: "12000", modalPaisePerQtl: 1_200_000, main: "12,000", other: "₹120 किलो" },
  ] as const)("$priceText $unitHi also reads as $other", ({ main, other, ...card }) => {
    const lines = priceLines(card);
    expect(lines.main).toEqual({ amount: main, unitHi: card.unitHi });
    expect(lines.other).toBe(other);
  });

  it("groups lakhs the Indian way", () => {
    expect(rupees(150000)).toBe("1,50,000");
  });
});
