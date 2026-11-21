import { netPaisePerQtl } from "../domain/offer";
import type { CropInfo } from "../ports/priceQuoteRepo";
import type { VillageOffer } from "../ports/offerRepo";
import { hindiNumberWords } from "./hindiNumber";
import { rupeesSpoken, rupeesText } from "./rupees";
import type { OfferLine } from "./turnResponse";

/**
 * A buyer's offer as the farmer hears and sees it (D48 e, rule 4): the buyer's name, the time it
 * was set and "ख़रीदार का भाव", what is deducted and what is left, and until when it stands. Text
 * only from this template and database values (rule 3); speech in words, the card in digits.
 */

const UNIT_HI = { kg: "किलो", quintal: "क्विंटल" } as const;
const IST_OFFSET_MS = 5.5 * 3_600_000;

/** Hours and minutes in India time. */
function istClock(iso: string): { h: number; m: number } {
  const t = new Date(new Date(iso).getTime() + IST_OFFSET_MS);
  return { h: t.getUTCHours(), m: t.getUTCMinutes() };
}

/** The part of the day as a villager says it before a clock time. */
function dayPart(h: number): string {
  if (h >= 4 && h < 12) return "सुबह";
  if (h >= 12 && h < 16) return "दोपहर";
  if (h >= 16 && h < 20) return "शाम";
  return "रात";
}

/** "सुबह 10:42", "रात 12:00": a clock time in India time for the card, 12-hour with the part of the day. */
export function clockText(iso: string): string {
  const { h, m } = istClock(iso);
  return `${dayPart(h)} ${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")}`;
}

/** "सुबह दस बजकर बयालीस मिनट", "रात बारह बजे": a clock time for speech. */
export function clockSpoken(iso: string): string {
  const { h, m } = istClock(iso);
  const twelve = h % 12 === 0 ? 12 : h % 12;
  const hour = hindiNumberWords(twelve);
  return m === 0 ? `${dayPart(h)} ${hour} बजे` : `${dayPart(h)} ${hour} बजकर ${hindiNumberWords(m)} मिनट`;
}

/** Per the crop's unit, as on the mandi price: paise per kg for vegetables sold by the kilo. */
const perUnit = (paisePerQtl: number, unit: CropInfo["unitDisplay"]) => (unit === "kg" ? Math.round(paisePerQtl / 100) : paisePerQtl);

export function renderOffer(crop: CropInfo, offer: VillageOffer): { speech: string; line: OfferLine } {
  const unitHi = UNIT_HI[crop.unitDisplay];
  const price = perUnit(offer.pricePaisePerQtl, crop.unitDisplay);
  const net = perUnit(netPaisePerQtl(offer), crop.unitDisplay);
  const hasDeductions = offer.deductions.length > 0;

  const deductions = offer.deductions.map((d) =>
    d.kind === "bps"
      ? { labelHi: d.labelHi, text: `${Number((d.amount / 100).toFixed(2))}%` }
      : { labelHi: d.labelHi, text: `₹${rupeesText(perUnit(d.amount, crop.unitDisplay))} ${unitHi}` },
  );

  const sentences = [
    `${offer.buyerName} आज ${clockSpoken(offer.createdAt)} से ${crop.nameHi} ${rupeesSpoken(price)} ${unitHi} पर ख़रीद रहे हैं.`,
    hasDeductions
      ? `${offer.deductions.map((d) => d.labelHi).join(", ")} काटकर आपको ${rupeesSpoken(net)} ${unitHi} मिलेंगे.`
      : "इसमें कोई कटौती नहीं है.",
    `यह ख़रीदार का भाव है, ${clockSpoken(offer.validUntil)} तक.`,
  ];

  return {
    speech: sentences.join(" "),
    line: {
      buyerName: offer.buyerName,
      unit: crop.unitDisplay,
      unitHi,
      pricePaise: price,
      priceText: rupeesText(price),
      netPaise: net,
      netText: rupeesText(net),
      deductions,
      setAt: offer.createdAt,
      setAtLabelHi: `आज ${clockText(offer.createdAt)} बजे`,
      validUntil: offer.validUntil,
      validUntilLabelHi: `${clockText(offer.validUntil)} बजे तक`,
      sourceLabelHi: "ख़रीदार का भाव",
      buyerCollects: offer.buyerCollects,
    },
  };
}
