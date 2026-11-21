import { netPaisePerQtl } from "../pricing/offerNet";
import { istMidnightAfter } from "./dates";
import { cleanLine } from "./earlyAccess";

/**
 * A buyer's offer (D48 e): what they pay for a crop, every deduction they will make, how much they
 * take, from which villages, and until when. Pure rules; money in integer paise per quintal.
 */

export type DeductionKind = "paise_per_qtl" | "bps";

/** One listed deduction: a fixed amount per quintal, or a share of the price in basis points. */
export interface Deduction {
  labelHi: string;
  kind: DeductionKind;
  amount: number;
}

export type OfferStatus = "live" | "replaced" | "withdrawn" | "expired";

export interface Offer {
  id: string;
  buyerId: string;
  cropId: number;
  pricePaisePerQtl: number;
  deductions: Deduction[];
  minKg: number;
  maxKg: number;
  pickupVillageIds: number[];
  buyerCollects: boolean;
  validUntil: string;
  status: OfferStatus;
  setVia: "web" | "call";
  /** The call it was set on (D49 b), shown to the buyer with a "not me" button; null when set on the website. */
  setCallInteractionId: string | null;
  createdAt: string;
}

/** How long an offer stands, as the buyer chooses it; it never runs past midnight India time. */
export const VALIDITY = ["30m", "2h", "today"] as const;
export type Validity = (typeof VALIDITY)[number];

export const MAX_DEDUCTIONS = 8;
export const DEDUCTION_LABEL_MAX = 40;
/** ₹1 to ₹1,00,000 a quintal: wider than any vegetable or grain, narrow enough to catch a typo of zeros. */
export const PRICE_PAISE_MIN = 100;
export const PRICE_PAISE_MAX = 10_000_000;
export const KG_MAX = 1_000_000;
export const MAX_PICKUP_VILLAGES = 50;

export interface OfferInput {
  cropId: number;
  pricePaisePerQtl: number;
  deductions: Deduction[];
  minKg: number;
  maxKg: number;
  pickupVillageIds: number[];
  buyerCollects: boolean;
  validFor: string;
}

export type OfferField = "cropId" | "pricePaisePerQtl" | "deductions" | "quantity" | "pickupVillageIds" | "validFor";

export type CheckedOffer = Omit<OfferInput, "validFor"> & { validFor: Validity };

const isValidity = (v: string): v is Validity => (VALIDITY as readonly string[]).includes(v);
const isInt = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;

function checkDeductions(list: Deduction[]): Deduction[] | null {
  if (list.length > MAX_DEDUCTIONS) return null;
  const clean: Deduction[] = [];
  for (const d of list) {
    const labelHi = cleanLine(d.labelHi, DEDUCTION_LABEL_MAX);
    if (!labelHi) return null;
    // A share is at most 100% (10,000 bps); a fixed amount at most the highest price allowed.
    const ok = d.kind === "bps" ? isInt(d.amount, 1, 10_000) : d.kind === "paise_per_qtl" ? isInt(d.amount, 1, PRICE_PAISE_MAX) : false;
    if (!ok) return null;
    clean.push({ labelHi, kind: d.kind, amount: d.amount });
  }
  return clean;
}

export function checkOffer(input: OfferInput, known: { cropIds: ReadonlySet<number>; villageIds: ReadonlySet<number> }): { ok: true; value: CheckedOffer } | { ok: false; fields: OfferField[] } {
  const fields: OfferField[] = [];
  if (!known.cropIds.has(input.cropId)) fields.push("cropId");
  if (!isInt(input.pricePaisePerQtl, PRICE_PAISE_MIN, PRICE_PAISE_MAX)) fields.push("pricePaisePerQtl");
  const deductions = checkDeductions(input.deductions);
  // Deductions may not take the whole price: the farmer must be left with something.
  const priceOk = !fields.includes("pricePaisePerQtl");
  if (!deductions || (priceOk && netPaisePerQtl({ pricePaisePerQtl: input.pricePaisePerQtl, deductions }) <= 0)) fields.push("deductions");
  if (!isInt(input.minKg, 1, KG_MAX) || !isInt(input.maxKg, 1, KG_MAX) || input.minKg > input.maxKg) fields.push("quantity");
  const villages = [...new Set(input.pickupVillageIds)];
  if (villages.length === 0 || villages.length > MAX_PICKUP_VILLAGES || !villages.every((v) => known.villageIds.has(v))) fields.push("pickupVillageIds");
  if (!isValidity(input.validFor)) fields.push("validFor");
  if (fields.length || !deductions || !isValidity(input.validFor)) return { ok: false, fields };
  return { ok: true, value: { ...input, deductions, pickupVillageIds: villages.sort((a, b) => a - b), validFor: input.validFor } };
}

/** The end of `validFor` from `now`, never past the coming midnight in India. */
export function validUntil(now: Date, validFor: Validity): Date {
  const midnight = istMidnightAfter(now);
  const wanted = validFor === "30m" ? new Date(now.getTime() + 30 * 60_000) : validFor === "2h" ? new Date(now.getTime() + 2 * 3_600_000) : midnight;
  return wanted < midnight ? wanted : midnight;
}

