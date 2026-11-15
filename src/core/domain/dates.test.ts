import { describe, expect, it } from "vitest";
import { addDays, daysBetween, fromIndianDate, isIsoDate, istDate, toIndianDate } from "./dates";

describe("istDate", () => {
  it.each([
    ["2026-11-14T18:29:59Z", "2026-11-14", "just before midnight in India"],
    ["2026-11-14T18:30:00Z", "2026-11-15", "midnight in India is still the 14th in UTC"],
    ["2026-11-15T06:00:00Z", "2026-11-15", "midday"],
  ])("%s is %s (%s)", (instant, expected) => {
    expect(istDate(new Date(instant))).toBe(expected);
  });
});

describe("calendar arithmetic", () => {
  it("adds days across a month and a year end", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("counts whole days between dates", () => {
    expect(daysBetween("2026-11-12", "2026-11-15")).toBe(3);
    expect(daysBetween("2026-11-15", "2026-11-15")).toBe(0);
  });
});

describe("data.gov.in date formats", () => {
  it.each([
    ["15/11/2026", "2026-11-15"],
    ["10-11-2026", "2026-11-10"],
    [" 01/01/2027 ", "2027-01-01"],
    ["31/02/2026", null],
    ["2026-11-15", null],
    ["", null],
  ])("%j reads as %j", (input, expected) => {
    expect(fromIndianDate(input)).toBe(expected);
  });

  it("writes the filter format", () => {
    expect(toIndianDate("2026-11-05")).toBe("05-11-2026");
  });

  it("validates ISO dates strictly", () => {
    expect(isIsoDate("2026-11-15")).toBe(true);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("15/11/2026")).toBe(false);
  });
});
