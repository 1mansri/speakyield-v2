import type { IndianMobile } from "../domain/phone";

/** A phone number as stored: ciphertext to read it back, and a keyed hash to find it (docs/06). */
export type SealedPhone = { ciphertext: string; hash: string };

/**
 * Encrypts phone numbers and makes their lookup hash. The hash is the same for the same number
 * every time (so a caller's number finds their record) and reveals nothing without the key.
 */
export interface PhoneVault {
  seal(phone: IndianMobile): SealedPhone;
  hash(phone: IndianMobile): string;
  /** Throws if the ciphertext was not made with this vault's key or was changed. */
  open(ciphertext: string): IndianMobile;
}
