import { describe, expect, it } from "vitest";
import { daysAgoSpoken, hindiNumberWords } from "./hindiNumber";

describe("hindiNumberWords", () => {
  it.each([
    [0, "शून्य"],
    [1, "एक"],
    [5, "पाँच"],
    [19, "उन्नीस"],
    [21, "इक्कीस"],
    [45, "पैंतालीस"],
    [99, "निन्यानबे"],
    [100, "एक सौ"],
    [105, "एक सौ पाँच"],
    [250, "दो सौ पचास"],
    [1_000, "एक हज़ार"],
    [2_150, "दो हज़ार एक सौ पचास"],
    [19_500, "उन्नीस हज़ार पाँच सौ"],
    [20_470, "बीस हज़ार चार सौ सत्तर"],
    [21_380, "इक्कीस हज़ार तीन सौ अस्सी"],
    [100_000, "एक लाख"],
    [125_000, "एक लाख पच्चीस हज़ार"],
    [9_99_999, "नौ लाख निन्यानबे हज़ार नौ सौ निन्यानबे"],
    [1_00_00_000, "एक करोड़"],
    [12_34_56_789, "बारह करोड़ चौंतीस लाख छप्पन हज़ार सात सौ नवासी"],
  ])("%i → %s", (n, words) => {
    expect(hindiNumberWords(n)).toBe(words);
  });

  it("has a distinct word for every number below a hundred", () => {
    const words = Array.from({ length: 100 }, (_, i) => hindiNumberWords(i));
    expect(new Set(words).size).toBe(100);
  });

  it.each([-1, 2.5, Number.NaN])("refuses %s", (n) => {
    expect(() => hindiNumberWords(n)).toThrow(RangeError);
  });
});

describe("daysAgoSpoken", () => {
  it.each([
    [0, "आज"],
    [1, "कल"],
    [3, "तीन दिन पहले"],
    [13, "तेरह दिन पहले"],
  ])("%i → %s", (d, s) => {
    expect(daysAgoSpoken(d)).toBe(s);
  });
});
