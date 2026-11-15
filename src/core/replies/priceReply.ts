import { daysBetween, type IsoDate } from "../domain/dates";
import type { CropInfo, PriceQuote } from "../ports/priceQuoteRepo";
import type { Card } from "./turnResponse";

/**
 * Price reply (docs/05 §5). Text comes only from this template and database values (rule 3).
 * Phase 0 speaks numbers as digits; the Hindi number-word formatter arrives with speech in Phase 1.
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
  const dateWord = dateLabelHi(ageDays);

  const priceText = rupeesText(pricePaise);
  const unitHi = UNIT_HI[crop.unitDisplay];

  const sentences = [
    `${quote.market.spokenNameHi} मंडी में ${dateWord} ${crop.nameHi} का भाव ${priceText} रुपये ${unitHi} रहा.`,
    `यह भाव ${SOURCE_SPEECH_HI[quote.source]} का है.`,
  ];
  if (stale) sentences.push(`यह भाव ${ageDays} दिन पुराना है.`);

  return {
    speech: sentences.join(" "),
    card: {
      kind: "price",
      crop: cropRef,
      unit: crop.unitDisplay,
      pricePaise,
      priceText,
      unitHi,
      modalPaisePerQtl: quote.modalPaisePerQtl,
      market: quote.market,
      priceDate: quote.priceDate,
      dateLabelHi: dateWord,
      ageDays,
      stale,
      staleLabelHi: stale ? `पुराना भाव: ${ageDays} दिन पहले का` : null,
      source: quote.source,
      sourceLabelHi: SOURCE_LABEL_HI[quote.source],
    },
  };
}
