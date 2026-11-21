/**
 * The buyer's offer form speaks the crop's own unit (rupees a kilo for vegetables, a quintal for
 * grain) and quintals for quantity; the API takes integer paise per quintal and kg (docs/04).
 * These turn what the buyer typed into those numbers, and back for "change". Null when unreadable.
 */
export type Unit = "kg" | "quintal";

/** "24", "24.5", "₹1,250" → paise; at most two decimals. */
export function rupeesToPaise(text: string): number | null {
  const clean = text.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

/** Rupees per the crop's unit → paise per quintal. */
export function perUnitToPerQtl(text: string, unit: Unit): number | null {
  const paise = rupeesToPaise(text);
  return paise === null ? null : unit === "kg" ? paise * 100 : paise;
}

/** "2" or "1.5" percent → basis points. */
export function percentToBps(text: string): number | null {
  const clean = text.replace(/[%\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

/** Quintals (decimals allowed) → whole kg. */
export function quintalsToKg(text: string): number | null {
  const clean = text.replace(/\s/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

/** Back to the form: paise per quintal → rupees per the unit, trailing zeros dropped. */
export function perQtlToPerUnitText(paisePerQtl: number, unit: Unit): string {
  const paise = unit === "kg" ? paisePerQtl / 100 : paisePerQtl;
  return String(Number((paise / 100).toFixed(2)));
}

export const kgToQuintalsText = (kg: number) => String(Number((kg / 100).toFixed(2)));
export const bpsToPercentText = (bps: number) => String(Number((bps / 100).toFixed(2)));
