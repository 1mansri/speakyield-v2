import { HINDI_0_TO_99, HINDI_SCALE } from "../domain/hindiNumberWords";

/**
 * A whole number as spoken Hindi words, in the Indian system (docs/05 §5):
 * 2150 → "दो हज़ार एक सौ पचास", 125000 → "एक लाख पच्चीस हज़ार". Speech says numbers in words so
 * every voice reads them the same way; the screen shows digits.
 */
export function hindiNumberWords(value: number): string {
  if (!Number.isInteger(value) || value < 0) throw new RangeError(`hindiNumberWords takes a whole number ≥ 0, got ${value}`);
  if (value < 100) return HINDI_0_TO_99[value]!;

  const parts: string[] = [];
  let rest = value;
  const take = (size: number, word: string) => {
    const count = Math.floor(rest / size);
    if (count > 0) {
      parts.push(`${hindiNumberWords(count)} ${word}`);
      rest -= count * size;
    }
  };
  take(10_000_000, HINDI_SCALE.crore);
  take(100_000, HINDI_SCALE.lakh);
  take(1_000, HINDI_SCALE.thousand);
  take(100, HINDI_SCALE.hundred);
  if (rest > 0) parts.push(HINDI_0_TO_99[rest]!);
  return parts.join(" ");
}

/** "आज", "कल", "तीन दिन पहले": how old a price is, in words for speech. */
export function daysAgoSpoken(ageDays: number): string {
  if (ageDays <= 0) return "आज";
  if (ageDays === 1) return "कल";
  return `${hindiNumberWords(ageDays)} दिन पहले`;
}
