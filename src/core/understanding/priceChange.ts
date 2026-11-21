import { normalise, tokens } from "./normalise";
import { readNumber } from "./quantity";

/**
 * A buyer's spoken price change (D49 b): "पचास रुपये बढ़ाओ", "बीस रुपये कम करो", "भाव चौबीस सौ कर
 * दो", "चौबीस रुपये पचास पैसे". The hosted model passes the buyer's own words; this reads them, so
 * the model never turns speech into a number we act on. Amounts are per the unit said after them
 * ("पचास रुपये क्विंटल"), else per the crop's own unit.
 */

export type PriceChange = { kind: "up" | "down" | "set"; paise: number; unit: "kg" | "quintal" | null };

const n = (w: string) => normalise(w);
const RUPEE = new Set(["रुपये", "रुपया", "रुपए", "रूपये", "रूपया", "रूपए", "रुपैया", "रु", "rupees", "rupee", "rs"].map(n));
const PAISE = new Set(["पैसे", "पैसा", "paise"].map(n));
const UNIT = new Map<string, "kg" | "quintal">([
  ...["किलो", "केजी", "kg", "kilo"].map((u) => [n(u), "kg"] as const),
  ...["क्विंटल", "कुंतल", "कुंटल", "क्विन्टल", "quintal"].map((u) => [n(u), "quintal"] as const),
]);
const UP = ["बढ़", "बढा", "ज़्यादा", "जादा", "ऊपर", "badha", "increase"].map(n);
const DOWN = ["घट", "कम", "नीचे", "ghata", "kam", "decrease"].map(n);
const SET = ["कर", "रख"].map(n);
const AMBIGUOUS = new Set(["एक", "दो"].map(n));

const startsWithAny = (tok: string, stems: string[]) => stems.some((s) => tok.startsWith(s));

export function parsePriceChange(text: string): PriceChange | null {
  // "₹2,450" → "2450": the rupee sign and digit grouping are not words.
  const t = tokens(normalise(text.replace(/(\d),(?=\d)/g, "$1").replace(/₹/g, " ")));
  const up = t.some((w) => startsWithAny(w, UP));
  const down = t.some((w) => startsWithAny(w, DOWN));
  if (up && down) return null;

  for (let i = 0; i < t.length; i += 1) {
    const rupees = readNumber(t, i);
    if (!rupees || rupees.value <= 0) continue;
    let next = rupees.next;
    const digits = t.slice(i, next).every((w) => /^\d/.test(w));
    const hasRupee = RUPEE.has(t[next] ?? "");
    const hasPaiseOnly = PAISE.has(t[next] ?? "");
    const beforeDirection = startsWithAny(t[next] ?? "", [...UP, ...DOWN]);
    // "चौबीस सौ कर दो", "पच्चीस सौ रख दीजिए": a number before "कर" or "रख" sets the price.
    const lone = t.slice(i, next);
    const beforeSet = startsWithAny(t[next] ?? "", SET) && !(lone.length === 1 && AMBIGUOUS.has(lone[0]!));
    // A number in words counts only with a money word, a direction or a "set" after it: "दो" is also "give".
    if (!digits && !hasRupee && !hasPaiseOnly && !beforeDirection && !beforeSet) continue;

    let paise = hasPaiseOnly ? Math.round(rupees.value) : Math.round(rupees.value * 100);
    if (hasRupee || hasPaiseOnly) next += 1;
    if (hasRupee) {
      const p = readNumber(t, next);
      if (p && PAISE.has(t[p.next] ?? "") && p.value < 100) {
        paise += Math.round(p.value);
        next = p.next + 1;
      }
    }
    const unit = UNIT.get(t[next] ?? "") ?? null;
    return { kind: up ? "up" : down ? "down" : "set", paise, unit };
  }
  return null;
}

/** How long a changed offer stands, if the buyer said it: "आधा घंटा", "दो घंटे", "आज रात तक". */
export function parseValidity(text: string): "30m" | "2h" | "today" | null {
  const s = ` ${normalise(text)} `;
  if (/ (आधा घंटा|आधे घंटे|तीस मिनट|30 मिनट) /.test(s)) return "30m";
  if (/ (दो घंटे|दो घंटा|2 घंटे|2 घंटा) /.test(s)) return "2h";
  if (/ (आज|रात तक|दिन भर|पूरे दिन|शाम तक) /.test(s)) return "today";
  return null;
}
