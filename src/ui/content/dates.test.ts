import { describe, expect, it } from "vitest";
import { dateEn, dateHi, dayMonthHi } from "./dates";

describe("dates as people say them", () => {
  it.each([
    ["2026-11-15", "15 नवंबर 2026", "15 नवंबर", "15 Nov 2026"],
    ["2026-02-03", "3 फ़रवरी 2026", "3 फ़रवरी", "3 Feb 2026"],
  ])("%s", (iso, hi, short, en) => {
    expect(dateHi(iso)).toBe(hi);
    expect(dayMonthHi(iso)).toBe(short);
    expect(dateEn(iso)).toBe(en);
  });
});
