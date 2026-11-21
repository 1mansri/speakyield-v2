import { HINDI_0_TO_99 } from "../domain/hindiNumberWords";
import { normalise } from "./normalise";

/**
 * Hindi numbers and units in spoken quantities (docs/05 §3 step 1): digits ("50"), words
 * ("पचास", "ढाई सौ", "डेढ़ हज़ार"), the fractions डेढ़ (1½), ढाई (2½), साढ़े (+½), सवा (+¼),
 * पौने (−¼), and the units किलो and क्विंटल. मन and बोरा are recognised but have no fixed weight
 * until it is confirmed in the field, so they come back with `kg: null` and the app must ask.
 * Works on normalised tokens (see normalise.ts).
 */

export type QuantityUnit = "kg" | "quintal" | "man" | "bora";

export interface Quantity {
  value: number;
  unit: QuantityUnit | null;
  /** Kilograms when the unit is known (no unit means kilograms for a vegetable); null for मन/बोरा. */
  kg: number | null;
}

const n = (w: string) => normalise(w);

const SMALL = new Map<string, number>(HINDI_0_TO_99.map((w, i) => [n(w), i]));
for (const [w, v] of [["छः", 6], ["छे", 6], ["दुई", 2]] as const) SMALL.set(n(w), v);

const WHOLE_FRACTIONS = new Map<string, number>([
  [n("डेढ़"), 1.5],
  [n("डेढ"), 1.5],
  [n("ढाई"), 2.5],
  [n("अढ़ाई"), 2.5],
]);

/** Modifiers that change the number after them. */
const MODIFIERS = new Map<string, number>([
  [n("साढ़े"), 0.5],
  [n("साढे"), 0.5],
  [n("सवा"), 0.25],
  [n("पौने"), -0.25],
]);

const SCALES = new Map<string, number>([
  [n("सौ"), 100],
  [n("हज़ार"), 1_000],
  [n("हजार"), 1_000],
  [n("लाख"), 100_000],
]);

const UNITS = new Map<string, QuantityUnit>([
  ...["किलो", "किलोग्राम", "केजी", "kg", "kilo", "kilos", "kgs"].map((u) => [n(u), "kg"] as const),
  ...["क्विंटल", "क्वींटल", "कुंतल", "कुंटल", "कुन्तल", "क्विन्टल", "quintal", "quintals"].map((u) => [n(u), "quintal"] as const),
  ...["मन"].map((u) => [n(u), "man"] as const),
  ...["बोरा", "बोरी", "बोरे"].map((u) => [n(u), "bora"] as const),
]);

const KG_PER_UNIT: Record<QuantityUnit, number | null> = { kg: 1, quintal: 100, man: null, bora: null };

function wordValue(token: string): number | null {
  if (/^\d+(\.\d+)?$/.test(token)) return Number(token);
  return SMALL.get(token) ?? WHOLE_FRACTIONS.get(token) ?? null;
}

/** Reads one number starting at `start`; returns its value and the index after it, or null. */
export function readNumber(t: string[], start: number): { value: number; next: number } | null {
  let i = start;
  // "दो हज़ार तीन सौ पचास": thousands (and up) in `total`, hundreds in `hundreds`, the rest in `unit`.
  let total = 0;
  let hundreds = 0;
  let unit: number | null = null;
  let modifier = 0;
  let any = false;

  while (i < t.length) {
    const tok = t[i]!;
    const mod = MODIFIERS.get(tok);
    if (mod !== undefined && unit === null) {
      modifier = mod;
      i += 1;
      continue;
    }
    const v = wordValue(tok);
    if (v !== null && unit === null) {
      unit = v + modifier;
      modifier = 0;
      any = true;
      i += 1;
      continue;
    }
    const scale = SCALES.get(tok);
    if (scale !== undefined) {
      // "सौ" alone is a hundred; "ढाई सौ" is 250; "डेढ़ हज़ार" is 1500.
      if (scale === 100) hundreds += (unit ?? 1 + modifier) * 100;
      else {
        total += (hundreds + (unit ?? (hundreds > 0 ? 0 : 1 + modifier))) * scale;
        hundreds = 0;
      }
      unit = null;
      modifier = 0;
      any = true;
      i += 1;
      continue;
    }
    break;
  }
  if (!any) return null;
  return { value: total + hundreds + (unit ?? 0), next: i };
}

/**
 * The first quantity in the sentence, with the unit that follows it. A number in words counts only
 * with a unit after it, because "दो" is also "give" ("भाव बता दो") and "एक" also "a"; digits count alone.
 */
export function parseQuantity(t: string[]): Quantity | null {
  for (let i = 0; i < t.length; i += 1) {
    const num = readNumber(t, i);
    if (!num || num.value <= 0) continue;
    const unit = UNITS.get(t[num.next] ?? "") ?? null;
    const digitsOnly = t.slice(i, num.next).every((tok) => /^\d/.test(tok));
    if (unit === null && !digitsOnly) continue;
    const perUnit = unit === null ? 1 : KG_PER_UNIT[unit];
    return { value: num.value, unit, kg: perUnit === null ? null : Math.round(num.value * perUnit) };
  }
  return null;
}
