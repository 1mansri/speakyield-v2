/**
 * An Indian mobile number in one form, "+91XXXXXXXXXX" (D48: every role is found by its number).
 * Pure rules only; encryption and the lookup hash are behind the PhoneVault port.
 */
export type IndianMobile = string & { readonly __brand: "IndianMobile" };

/** 10 digits starting 6 to 9, optionally after +91, 91 or 0: what a person types or we store. */
const MOBILE = /^(?:\+?91|0)?([6-9]\d{9})$/;
/**
 * What the phone network hands over as the caller: also 0091 before the mobile, or a three-digit
 * trunk code. Sarvam's "User identifier" on an inbound Plivo call was "022" and the 10-digit
 * mobile (13 digits, 23 Nov 2026); on an outbound call it was "0" and the mobile.
 */
const CALLER = /^(?:0091|0[1-9]\d)([6-9]\d{9})$/;

/** The number as "+91XXXXXXXXXX", or null when it is not an Indian mobile number. */
export function parseIndianMobile(raw: string): IndianMobile | null {
  const digits = raw.trim().replace(/[\s\-().]/g, "");
  const match = MOBILE.exec(digits);
  return match ? (`+91${match[1]}` as IndianMobile) : null;
}

/** The caller's number as the phone network gives it, as "+91XXXXXXXXXX"; never for typed input. */
export function parseCallerNumber(raw: string): IndianMobile | null {
  const mobile = parseIndianMobile(raw);
  if (mobile) return mobile;
  const match = CALLER.exec(raw.trim().replace(/[\s\-().]/g, ""));
  return match ? (`+91${match[1]}` as IndianMobile) : null;
}

/** "98765 43210": how a number is read back to its owner. Never shown to anyone else. */
export function formatIndianMobile(phone: IndianMobile): string {
  const local = phone.slice(3);
  return `${local.slice(0, 5)} ${local.slice(5)}`;
}
