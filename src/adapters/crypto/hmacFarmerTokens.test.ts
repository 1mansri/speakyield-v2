import { describe, expect, it } from "vitest";
import { HmacFarmerTokens } from "./hmacFarmerTokens";

const key = Buffer.alloc(32, 7).toString("base64");
const NOW = "2026-11-21T06:00:00.000Z";

describe("HmacFarmerTokens", () => {
  const tokens = new HmacFarmerTokens(key);
  const token = tokens.issue("farmer-1", "2026-12-21T06:00:00.000Z");

  it("gives back the farmer for a token it issued, until it runs out", () => {
    expect(tokens.verify(token, NOW)).toBe("farmer-1");
    expect(tokens.verify(token, "2026-12-21T06:00:00.000Z")).toBeNull();
  });

  it("refuses a changed farmer, a changed expiry, another key's token, and junk", () => {
    const [v, , exp, sig] = token.split(".");
    expect(tokens.verify(`${v}.farmer-2.${exp}.${sig}`, NOW)).toBeNull();
    expect(tokens.verify(`${v}.farmer-1.9999999999.${sig}`, NOW)).toBeNull();
    expect(new HmacFarmerTokens(Buffer.alloc(32, 8).toString("base64")).verify(token, NOW)).toBeNull();
    expect(tokens.verify("nonsense", NOW)).toBeNull();
  });
});
