import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";
import { parseIndianMobile, type IndianMobile } from "@/core/domain/phone";
import type { PhoneVault, SealedPhone } from "@/core/ports/phoneVault";

/**
 * Phone numbers at rest (docs/06): AES-256-GCM with a random 96-bit nonce for reading back, and
 * HMAC-SHA256 for the lookup hash. Both keys are derived from the one PHONE_ENCRYPTION_KEY with
 * HKDF (docs/06 rule 2: one variable per service), so the hash key never decrypts anything.
 * Ciphertext format: "v1.<nonce>.<ciphertext+tag>", base64url.
 */
export class AesPhoneVault implements PhoneVault {
  private readonly encKey: Buffer;
  private readonly hashKey: Buffer;

  /** `rootKey`: 32 random bytes, base64 (as checked by env.ts). */
  constructor(rootKey: string) {
    const root = Buffer.from(rootKey, "base64");
    if (root.length !== 32) throw new Error("phone key must be 32 bytes");
    this.encKey = Buffer.from(hkdfSync("sha256", root, Buffer.alloc(0), "speakyield phone encryption v1", 32));
    this.hashKey = Buffer.from(hkdfSync("sha256", root, Buffer.alloc(0), "speakyield phone lookup v1", 32));
  }

  seal(phone: IndianMobile): SealedPhone {
    const nonce = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.encKey, nonce);
    const body = Buffer.concat([cipher.update(phone, "utf8"), cipher.final(), cipher.getAuthTag()]);
    return { ciphertext: `v1.${nonce.toString("base64url")}.${body.toString("base64url")}`, hash: this.hash(phone) };
  }

  hash(phone: IndianMobile): string {
    return createHmac("sha256", this.hashKey).update(phone).digest("base64url");
  }

  open(ciphertext: string): IndianMobile {
    const [version, nonceText, bodyText] = ciphertext.split(".");
    if (version !== "v1" || !nonceText || !bodyText) throw new Error("not a sealed phone number");
    const body = Buffer.from(bodyText, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", this.encKey, Buffer.from(nonceText, "base64url"));
    decipher.setAuthTag(body.subarray(body.length - 16));
    const plain = Buffer.concat([decipher.update(body.subarray(0, body.length - 16)), decipher.final()]).toString("utf8");
    const phone = parseIndianMobile(plain);
    if (!phone) throw new Error("sealed value is not a phone number");
    return phone;
  }
}
