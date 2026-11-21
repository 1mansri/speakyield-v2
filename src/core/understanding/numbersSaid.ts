import { normalise, tokens } from "./normalise";
import { readNumber } from "./quantity";

/**
 * Every number in a sentence, whether written in digits ("₹2,450", "10:42", "24.5") or in words
 * ("दो हज़ार चार सौ पचास", "चौबीस रुपये पचास पैसे"), for the transcript number check (D49 c).
 * "एक" and "दो" alone are left out: they are also "a" and "give" ("बता दो"), and no price or amount
 * is a bare one or two. "X रुपये Y पैसे" also yields X.YY, so "₹24.50" and the words agree.
 */
const RUPEE = new Set(["रुपये", "रुपया", "रुपए", "रूपये"].map(normalise));
const PAISE = new Set(["पैसे", "पैसा"].map(normalise));
const AMBIGUOUS = new Set(["एक", "दो"].map(normalise));

export function numbersIn(text: string): number[] {
  const t = tokens(normalise(text.replace(/(\d),(?=\d)/g, "$1").replace(/₹/g, " ")));
  const out: number[] = [];
  let i = 0;
  while (i < t.length) {
    const num = readNumber(t, i);
    if (!num) {
      i += 1;
      continue;
    }
    const words = t.slice(i, num.next);
    if (!(words.length === 1 && AMBIGUOUS.has(words[0]!))) out.push(num.value);
    // "चौबीस रुपये पचास पैसे" is also 24.5.
    if (RUPEE.has(t[num.next] ?? "")) {
      const p = readNumber(t, num.next + 1);
      if (p && PAISE.has(t[p.next] ?? "") && p.value < 100) out.push(num.value + p.value / 100);
    }
    i = num.next;
  }
  return out;
}

export type NumberMismatch = { value: number; line: string };

/**
 * The numbers the agent said that no tool reply of the call holds: each with the line it was in.
 * Tool replies are read with the same function, so words and digits compare equal.
 */
export function unbackedNumbers(agentLines: string[], toolReplies: string[]): NumberMismatch[] {
  const allowed = new Set(toolReplies.flatMap(numbersIn).map((v) => Math.round(v * 100)));
  return agentLines.flatMap((line) => numbersIn(line).filter((v) => !allowed.has(Math.round(v * 100))).map((value) => ({ value, line })));
}
