/**
 * An early-access request from the landing page's form (D44). Pure rules: what a valid request is.
 * The visitor writes a phone number or an email address in one box; either is accepted.
 */

export const EARLY_ACCESS_ROLES = ["farmer", "buyer", "investor", "partner"] as const;
export const EARLY_ACCESS_INTERESTS = ["call", "compare", "sell", "buy", "updates"] as const;

export type EarlyAccessRole = (typeof EARLY_ACCESS_ROLES)[number];
export type EarlyAccessInterest = (typeof EARLY_ACCESS_INTERESTS)[number];
export type PageLanguage = "hi" | "en";

export type Contact = { kind: "phone"; value: string } | { kind: "email"; value: string };

export interface EarlyAccessRequest {
  /** Made by the browser once per form fill; sending it again never sends a second email. */
  requestId: string;
  name: string;
  contact: Contact;
  role: EarlyAccessRole;
  interests: EarlyAccessInterest[];
  message: string | null;
  language: PageLanguage;
  receivedAt: string;
}

export const NAME_MAX = 80;
export const MESSAGE_MAX = 500;
const CONTACT_MAX = 120;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** An Indian mobile number: 10 digits starting 6 to 9, optionally after +91, 91 or 0. */
const MOBILE = /^(?:\+?91|0)?([6-9]\d{9})$/;

/** A phone number as "+91XXXXXXXXXX", an email as written (trimmed), or null when it is neither. */
export function parseContact(raw: string): Contact | null {
  const text = raw.trim();
  if (!text || text.length > CONTACT_MAX) return null;
  if (EMAIL.test(text)) return { kind: "email", value: text };
  const digits = text.replace(/[\s\-().]/g, "");
  const m = MOBILE.exec(digits);
  return m ? { kind: "phone", value: `+91${m[1]}` } : null;
}

/** Collapses runs of whitespace and strips control characters, so an email subject cannot be split. */
export function cleanLine(raw: string, max: number): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
