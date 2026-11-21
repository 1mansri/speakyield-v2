import { daysBetween, type IsoDate } from "../domain/dates";
import type { VillageOffer } from "../ports/offerRepo";
import type { CropInfo, PriceQuote } from "../ports/priceQuoteRepo";
import { renderOffer } from "./offerReply";
import { daysAgoSpoken, hindiNumberWords } from "./hindiNumber";
import { rupeesSpoken, rupeesText } from "./rupees";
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

export { rupeesSpoken, rupeesText };

export function renderPrice(input: {
  crop: CropInfo;
  quote: PriceQuote | null;
  today: IsoDate;
  staleAfterDays: number;
  /** The best live buyer offer for the village (B2): said first, because it is the freshest price. */
  offer?: VillageOffer | null;
}): { speech: string; card: Card } {
  const { crop, quote, today, staleAfterDays } = input;
  const cropRef = { slug: crop.slug, nameHi: crop.nameHi };
  const offer = input.offer ? renderOffer(crop, input.offer) : null;
  const offerFields = offer ? { offer: offer.line } : {};

  if (!quote) {
    return {
      speech: offer
        ? `${offer.speech} ${crop.nameHi} का मंडी भाव अभी उपलब्ध नहीं है.`
        : `${crop.nameHi} का भाव अभी उपलब्ध नहीं है. किसी मंडी से इसका सही भाव हमारे पास नहीं आया है.`,
      card: { kind: "no_price", crop: cropRef, ...offerFields },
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
    speech: offer ? `${offer.speech} ${sentences.join(" ")}` : sentences.join(" "),
    card: {
      ...offerFields,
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
