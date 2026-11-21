import { hindiNumberWords } from "./hindiNumber";

/**
 * Whole rupees, as a farmer says a price: 2083 paise → "21". Below one rupee the paise are kept
 * ("0.5"), so a real price never reads as zero. The exact paise stay in the card's data (D37).
 */
export function rupeesText(paise: number): string {
  if (paise < 100) return String(Number((paise / 100).toFixed(2)));
  return String(Math.round(paise / 100));
}

/** The same amount for speech: "इक्कीस रुपये", or "पचास पैसे" below one rupee. */
export function rupeesSpoken(paise: number): string {
  if (paise < 100) return `${hindiNumberWords(Math.round(paise))} पैसे`;
  return `${hindiNumberWords(Math.round(paise / 100))} रुपये`;
}
