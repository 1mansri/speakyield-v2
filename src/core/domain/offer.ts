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
  if (!deductions || (fields.length === 0 && netPaisePerQtl({ pricePaisePerQtl: input.pricePaisePerQtl, deductions }) <= 0)) fields.push("deductions");
  if (!isInt(input.minKg, 1, KG_MAX) || !isInt(input.maxKg, 1, KG_MAX) || input.minKg > input.maxKg) fields.push("quantity");
  const villages = [...new Set(input.pickupVillageIds)];
  if (villages.length === 0 || villages.length > MAX_PICKUP_VILLAGES || !villages.every((v) => known.villageIds.has(v))) fields.push("pickupVillageIds");
  if (!isValidity(input.validFor)) fields.push("validFor");
  if (fields.length || !deductions || !isValidity(input.validFor)) return { ok: false, fields };
  return { ok: true, value: { ...input, deductions, pickupVillageIds: villages.sort((a, b) => a - b), validFor: input.validFor } };
}

/** What the farmer keeps per quintal after the buyer's own listed deductions (before any delivery charge). */
export function netPaisePerQtl(offer: { pricePaisePerQtl: number; deductions: Deduction[] }): number {
  const fixed = offer.deductions.filter((d) => d.kind === "paise_per_qtl").reduce((s, d) => s + d.amount, 0);
  const share = offer.deductions.filter((d) => d.kind === "bps").reduce((s, d) => s + Math.round((offer.pricePaisePerQtl * d.amount) / 10_000), 0);
  return offer.pricePaisePerQtl - fixed - share;
}

const IST_OFFSET_MS = 5.5 * 3_600_000;

/** The end of `validFor` from `now`, never past the coming midnight in India. */
export function validUntil(now: Date, validFor: Validity): Date {
  const istNow = now.getTime() + IST_OFFSET_MS;
  const midnight = new Date(Math.floor(istNow / 86_400_000) * 86_400_000 + 86_400_000 - IST_OFFSET_MS);
  const wanted = validFor === "30m" ? new Date(now.getTime() + 30 * 60_000) : validFor === "2h" ? new Date(now.getTime() + 2 * 3_600_000) : midnight;
  return wanted < midnight ? wanted : midnight;
}

/**
 * The offer to tell a farmer who asks a price: the most kept per quintal after deductions; on a
 * tie, the one set most recently. Delivery is not in it (it depends on quantity; B4 ranks deals).
 */
export function bestOffer<T extends { pricePaisePerQtl: number; deductions: Deduction[]; createdAt: string }>(offers: T[]): T | null {
  let best: T | null = null;
  for (const o of offers) {
    if (!best) {
      best = o;
      continue;
    }
    const diff = netPaisePerQtl(o) - netPaisePerQtl(best);
    if (diff > 0 || (diff === 0 && o.createdAt > best.createdAt)) best = o;
  }
  return best;
}
