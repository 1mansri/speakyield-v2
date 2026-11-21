import { describe, expect, it } from "vitest";
import { parseIndianMobile, type IndianMobile } from "@/core/domain/phone";
import type { PhoneVault } from "@/core/ports/phoneVault";
import { AesPhoneVault } from "./aesPhoneVault";
import { FakePhoneVault } from "./fakePhoneVault";

const phone = (raw: string) => parseIndianMobile(raw) as IndianMobile;
const testKey = Buffer.alloc(32, 7).toString("base64");

const vaults: Record<string, () => PhoneVault> = {
  aes: () => new AesPhoneVault(testKey),
  fake: () => new FakePhoneVault(),
};

describe.each(Object.entries(vaults))("PhoneVault contract: %s", (_name, make) => {
  it("reads back the number it sealed", () => {
    const vault = make();
    expect(vault.open(vault.seal(phone("98765 43210")).ciphertext)).toBe("+919876543210");
  });

  it("gives the same lookup hash for the same number every time, and different ones for different numbers", () => {
    const vault = make();
    expect(vault.seal(phone("9876543210")).hash).toBe(vault.hash(phone("+91 98765 43210")));
    expect(vault.hash(phone("9876543210"))).not.toBe(vault.hash(phone("9876543211")));
  });

  it("refuses a value it did not seal", () => {
    expect(() => make().open("not-a-sealed-value")).toThrow();
  });
});

describe("AesPhoneVault", () => {
  it("never stores the number in the clear, and seals the same number differently each time", () => {
    const vault = new AesPhoneVault(testKey);
    const a = vault.seal(phone("9876543210"));
    const b = vault.seal(phone("9876543210"));
    expect(a.ciphertext).not.toContain("9876543210");
    expect(a.hash).not.toContain("9876543210");
    expect(a.ciphertext).not.toBe(b.ciphertext);
  });

  it("detects a changed ciphertext and a different key", () => {
    const vault = new AesPhoneVault(testKey);
    const { ciphertext } = vault.seal(phone("9876543210"));
    const tampered = ciphertext.slice(0, -2) + (ciphertext.endsWith("A") ? "BB" : "AA");
    expect(() => vault.open(tampered)).toThrow();
    expect(() => new AesPhoneVault(Buffer.alloc(32, 9).toString("base64")).open(ciphertext)).toThrow();
  });

  it("makes lookup hashes that depend on the key", () => {
    const other = new AesPhoneVault(Buffer.alloc(32, 9).toString("base64"));
    expect(new AesPhoneVault(testKey).hash(phone("9876543210"))).not.toBe(other.hash(phone("9876543210")));
  });
});
