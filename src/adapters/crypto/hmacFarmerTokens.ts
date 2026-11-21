import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import type { FarmerTokens } from "@/core/ports/farmerTokens";

/**
 * The website farmer's cookie (D48 c): "v1.<farmer id>.<expiry, unix seconds>.<HMAC-SHA256>",
 * base64url signature. The key is derived from PHONE_ENCRYPTION_KEY with HKDF under its own label,
 * as the phone keys are (docs/06 rule 2: one variable per service), so no new secret is needed and
 * this key never decrypts a number.
 */
export class HmacFarmerTokens implements FarmerTokens {
  private readonly key: Buffer;

  constructor(rootKey: string) {
    const root = Buffer.from(rootKey, "base64");
    if (root.length !== 32) throw new Error("root key must be 32 bytes");
    this.key = Buffer.from(hkdfSync("sha256", root, Buffer.alloc(0), "speakyield farmer cookie v1", 32));
  }

  private sign(body: string): string {
    return createHmac("sha256", this.key).update(body).digest("base64url");
  }

  issue(farmerId: string, expiresAt: string): string {
    const body = `v1.${farmerId}.${Math.floor(new Date(expiresAt).getTime() / 1000)}`;
    return `${body}.${this.sign(body)}`;
  }

  verify(token: string, now: string): string | null {
    const parts = token.split(".");
    if (parts.length !== 4 || parts[0] !== "v1") return null;
    const [, farmerId, expires, signature] = parts as [string, string, string, string];
    const expected = Buffer.from(this.sign(`v1.${farmerId}.${expires}`));
    const given = Buffer.from(signature);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    if (!/^\d+$/.test(expires) || Number(expires) * 1000 <= new Date(now).getTime()) return null;
    return farmerId;
  }
}
