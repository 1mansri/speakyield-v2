import { describe, expect, it } from "vitest";
import { senderAddress } from "./senderAddress";

describe("senderAddress", () => {
  it.each([
    [{ "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.1.1.1, 203.0.113.7" }, "203.0.113.7"],
    [{ "x-forwarded-for": "6.6.6.6, 198.51.100.4" }, "198.51.100.4"],
    [{ "x-forwarded-for": "198.51.100.4" }, "198.51.100.4"],
    [{}, "unknown"],
  ])("trusts only what the proxy wrote: %j", (headers, expected) => {
    expect(senderAddress(new Headers(headers))).toBe(expected);
  });
});
