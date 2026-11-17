import type { PriceCard } from "@/core/replies/turnResponse";

/** Indian digit grouping in Latin digits: 2400 → "2,400", 22.5 → "22.5". */
export function rupees(value: number): string {
  return value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

/**
 * The price card's two lines (D47, docs/13): the price in the unit the farmer thinks in, big, and
 * the same price in the other unit under it, so a vegetable shows "₹24 किलो" with "₹2,400 क्विंटल"
 * and a grain the other way round. Written as people say it, without the bookish "प्रति".
 */
export function priceLines(card: Pick<PriceCard, "unit" | "unitHi" | "priceText" | "modalPaisePerQtl">) {
  const perQtl = card.modalPaisePerQtl / 100;
  const main = { amount: rupees(Number(card.priceText)), unitHi: card.unitHi };
  const other = card.unit === "kg" ? `₹${rupees(perQtl)} क्विंटल` : `₹${rupees(perQtl / 100)} किलो`;
  return { main, other };
}
