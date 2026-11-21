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

/**
 * An amount a buyer is bound by, to the paisa: "24.5", "24", "0.5". Mandi prices are said in whole
 * rupees as farmers say them (D37); a buyer's offer is the price they will pay, so it is exact.
 */
export function rupeesExactText(paise: number): string {
  return String(Number((paise / 100).toFixed(2)));
}

/** The same for speech: "चौबीस रुपये पचास पैसे", "चौबीस रुपये", "पचास पैसे". */
export function rupeesExactSpoken(paise: number): string {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  if (rupees === 0) return `${hindiNumberWords(rest)} पैसे`;
  return rest === 0 ? `${hindiNumberWords(rupees)} रुपये` : `${hindiNumberWords(rupees)} रुपये ${hindiNumberWords(rest)} पैसे`;
}
