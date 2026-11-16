import { daysBetween, type IsoDate } from "../domain/dates";
import type { CropInfo, PriceQuote } from "../ports/priceQuoteRepo";
import { daysAgoSpoken, hindiNumberWords } from "./hindiNumber";
import type { Card } from "./turnResponse";

/**
 * Price reply (docs/05 §5). Text comes only from this template and database values (rule 3).
 * Speech says numbers in words ("इक्कीस रुपये"); the card shows digits ("₹21"). Both use whole
 * rupees; the exact paise stay in the card's data (D37).
 */

const SOURCE_LABEL_HI = {
  agmarknet: "सरकारी मंडी रिपोर्ट (एगमार्कनेट)",
  field_report: "टीम द्वारा दर्ज भाव",
} as const;

const SOURCE_SPEECH_HI = {
  agmarknet: "सरकारी एगमार्कनेट रिपोर्ट",
  field_report: "हमारी टीम द्वारा मंडी में दर्ज किए गए भाव",
} as const;

const UNIT_HI = { kg: "किलो", quintal: "क्विंटल" } as const;

/** On the card: "आज", "कल", "3 दिन पहले". */
export function dateLabelHi(ageDays: number): string {
  if (ageDays <= 0) return "आज";
  if (ageDays === 1) return "कल";
  return `${ageDays} दिन पहले`;
}

/**
 * Whole rupees, as a farmer says a price: 2083 paise → "21". Below one rupee the paise are kept
 * ("0.5"), so a real price never reads as zero. The exact paise stay in the card's data.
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

export function renderPrice(input: {
  crop: CropInfo;
  quote: PriceQuote | null;
  today: IsoDate;
  staleAfterDays: number;
}): { speech: string; card: Card } {
  const { crop, quote, today, staleAfterDays } = input;
  const cropRef = { slug: crop.slug, nameHi: crop.nameHi };

  if (!quote) {
    return {
      speech: `${crop.nameHi} का भाव अभी उपलब्ध नहीं है. किसी मंडी से इसका सही भाव हमारे पास नहीं आया है.`,
      card: { kind: "no_price", crop: cropRef },
    };
  }

  const ageDays = Math.max(0, daysBetween(quote.priceDate, today));
  const stale = ageDays > staleAfterDays;
  const pricePaise = crop.unitDisplay === "kg" ? Math.round(quote.modalPaisePerQtl / 100) : quote.modalPaisePerQtl;
  const unitHi = UNIT_HI[crop.unitDisplay];

  const sentences = [
    `${quote.market.spokenNameHi} मंडी में ${daysAgoSpoken(ageDays)} ${crop.nameHi} का भाव ${rupeesSpoken(pricePaise)} ${unitHi} रहा.`,
    `यह भाव ${SOURCE_SPEECH_HI[quote.source]} का है.`,
  ];
  if (stale) sentences.push(`यह भाव ${hindiNumberWords(ageDays)} दिन पुराना है.`);

  return {
    speech: sentences.join(" "),
    card: {
      kind: "price",
      crop: cropRef,
      unit: crop.unitDisplay,
      pricePaise,
      priceText: rupeesText(pricePaise),
      unitHi,
      modalPaisePerQtl: quote.modalPaisePerQtl,
      // The card keeps its v1 shape: the English name is for the landing page only.
      market: { slug: quote.market.slug, nameHi: quote.market.nameHi, spokenNameHi: quote.market.spokenNameHi },
      priceDate: quote.priceDate,
      dateLabelHi: dateLabelHi(ageDays),
      ageDays,
      stale,
      staleLabelHi: stale ? `पुराना भाव: ${ageDays} दिन पहले का` : null,
      source: quote.source,
      sourceLabelHi: SOURCE_LABEL_HI[quote.source],
    },
  };
}
