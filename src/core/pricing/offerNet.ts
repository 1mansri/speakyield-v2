import type { Deduction } from "../domain/offer";

/**
 * Money in hand from a buyer's offer (docs/04 Part B), per quintal, before any delivery charge:
 * the price minus every deduction the buyer listed. A share is taken of the price; amounts are
 * integer paise. B4 multiplies by quantity and takes the delivery charge on top.
 */
export function netPaisePerQtl(offer: { pricePaisePerQtl: number; deductions: Deduction[] }): number {
  const fixed = offer.deductions.filter((d) => d.kind === "paise_per_qtl").reduce((s, d) => s + d.amount, 0);
  const share = offer.deductions.filter((d) => d.kind === "bps").reduce((s, d) => s + Math.round((offer.pricePaisePerQtl * d.amount) / 10_000), 0);
  return offer.pricePaisePerQtl - fixed - share;
}

/**
 * The offer to tell a farmer who asks a price: the most kept per quintal after deductions; on a
 * tie, the one set most recently. Quantity is not known yet, so delivery and the quantity range
 * are not in it (B4 ranks deals with both).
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
