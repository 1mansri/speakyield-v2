/**
 * An Indian mobile number in one form, "+91XXXXXXXXXX" (D48: every role is found by its number).
 * Pure rules only; encryption and the lookup hash are behind the PhoneVault port.
 */
export type IndianMobile = string & { readonly __brand: "IndianMobile" };

/**
 * 10 digits starting 6 to 9, optionally after +91, 91, 0091, 091 or 0. Sarvam's "User identifier"
 * arrived as 13 digits on an inbound Plivo call and 11 on an outbound one (22 Nov 2026).
 */
const MOBILE = /^(?:\+?91|0091|091|0)?([6-9]\d{9})$/;

/** The number as "+91XXXXXXXXXX", or null when it is not an Indian mobile number. */
export function parseIndianMobile(raw: string): IndianMobile | null {
  const digits = raw.trim().replace(/[\s\-().]/g, "");
  const match = MOBILE.exec(digits);
  return match ? (`+91${match[1]}` as IndianMobile) : null;
}

/** "98765 43210": how a number is read back to its owner. Never shown to anyone else. */
export function formatIndianMobile(phone: IndianMobile): string {
  const local = phone.slice(3);
  return `${local.slice(0, 5)} ${local.slice(5)}`;
}
