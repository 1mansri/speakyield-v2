import { describe, expect, it } from "vitest";
import { parseCallerNumber, parseIndianMobile } from "./phone";

describe("parseIndianMobile", () => {
  it.each([
    ["9876543210", "+919876543210"],
    ["+919876543210", "+919876543210"],
    ["919876543210", "+919876543210"],
    ["09876543210", "+919876543210"],
    ["98765 43210", "+919876543210"],
  ])("reads %s as %s", (raw, want) => {
    expect(parseIndianMobile(raw)).toBe(want);
  });

  it.each(["5876543210", "02212345678", "1919876543210", "0229876543210", "abc", ""])("refuses %s", (raw) => {
    expect(parseIndianMobile(raw)).toBeNull();
  });
});

describe("parseCallerNumber: the caller as the phone network gives it", () => {
  it.each([
    ["0229876543210", "+919876543210"],
    ["0809876543210", "+919876543210"],
    ["0919876543210", "+919876543210"],
    ["00919876543210", "+919876543210"],
    ["09876543210", "+919876543210"],
    ["+919876543210", "+919876543210"],
  ])("reads %s as %s", (raw, want) => {
    expect(parseCallerNumber(raw)).toBe(want);
  });

  it.each(["0225876543210", "1229876543210", "00229876543210", "02212345678", "abc", ""])("refuses %s", (raw) => {
    expect(parseCallerNumber(raw)).toBeNull();
  });
});
