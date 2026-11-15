/**
 * Text as the recogniser wrote it → one comparable form (docs/05 §3 step 1):
 * - Unicode NFC; the nukta is dropped (ज़्यादा = ज्यादा) and chandrabindu becomes anusvara
 *   (कहाँ = कहां), because recognisers and people write both.
 * - Punctuation, including the danda (।) Sarvam ends sentences with, becomes a space.
 * - Devanagari digits become ASCII digits ("२१" = "21"); a decimal point between digits stays
 *   ("2.5"); Latin letters are lower-cased.
 */
const NUKTA = /़/g;
const CHANDRABINDU = /ँ/g;
const DEVANAGARI_DIGIT = /[०-९]/g;
const STRAY_POINT = /(?<!\d)\.|\.(?!\d)/g;
const PUNCTUATION = /[।॥,?!;:"'“”‘’()[\]{}<>/\\|_*~`@#$%^&+=…-]+/g;

export function normalise(text: string): string {
  return text
    .normalize("NFC")
    .replace(NUKTA, "")
    .replace(CHANDRABINDU, "ं")
    .replace(DEVANAGARI_DIGIT, (d) => String(d.charCodeAt(0) - 0x0966))
    .toLowerCase()
    .replace(STRAY_POINT, " ")
    .replace(PUNCTUATION, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(normalised: string): string[] {
  return normalised === "" ? [] : normalised.split(" ");
}
