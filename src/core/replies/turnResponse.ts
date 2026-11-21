import type { IsoDate } from "../domain/dates";
import type { PriceSourceKind } from "../domain/price";

/** What one turn returns, in every channel (docs/04). The web shows the card; a call speaks `speech`. */

export interface PriceCard {
  kind: "price";
  crop: { slug: string; nameHi: string };
  /** The unit the farmer thinks in for this crop. */
  unit: "kg" | "quintal";
  /** Modal price in paise per `unit`. */
  pricePaise: number;
  /** The same price as shown and spoken: whole rupees ("21" for 2083 paise); `pricePaise` stays exact. */
  priceText: string;
  /** "किलो" or "क्विंटल". */
  unitHi: string;
  modalPaisePerQtl: number;
  market: { slug: string; nameHi: string; spokenNameHi: string };
  priceDate: IsoDate;
  /** "आज", "कल" or "3 दिन पहले". */
  dateLabelHi: string;
  ageDays: number;
  stale: boolean;
  /** "पुराना भाव: 13 दिन पहले का" when stale, else null. */
  staleLabelHi: string | null;
  source: PriceSourceKind;
  sourceLabelHi: string;
  /** The best live buyer offer for this village, beside the mandi price (B2); null or absent when none. Added in v1, optional. */
  offer?: OfferLine | null;
}

/**
 * A buyer's live offer (D48 e). Rule 4 for an offer: the buyer's name, the time it was set and
 * "ख़रीदार का भाव". Amounts per the crop's unit, in paise, with whole-rupee text as on the price.
 */
export interface OfferLine {
  buyerName: string;
  unit: "kg" | "quintal";
  unitHi: string;
  pricePaise: number;
  priceText: string;
  /** What the farmer keeps after the buyer's listed deductions (before any delivery charge). */
  netPaise: number;
  netText: string;
  /** Each listed deduction as shown: "कमीशन" · "2%", "पल्लेदारी" · "₹5 क्विंटल". */
  deductions: { labelHi: string; text: string }[];
  setAt: string;
  /** "आज सुबह 10:42 बजे". */
  setAtLabelHi: string;
  validUntil: string;
  /** "शाम 6:30 बजे तक". */
  validUntilLabelHi: string;
  sourceLabelHi: string;
  buyerCollects: boolean;
}

/** No real price exists: the app says so and never shows a sample (CLAUDE.md rule 4). */
export interface NoPriceCard {
  kind: "no_price";
  crop: { slug: string; nameHi: string };
  /** A buyer may offer a price where no mandi reports one (B2). */
  offer?: OfferLine | null;
}

/** Why the farmer is being asked to choose a crop. */
export type ChooseCropReason = "need_crop" | "not_understood" | "not_understood_again" | "not_yet" | "help";

/**
 * Crop choices, as data (rule 14): the web shows photo tiles, a phone call would read them out with
 * a key for each. `titleHi` is the line above the tiles.
 */
export interface ChooseCropCard {
  kind: "choose_crop";
  reason: ChooseCropReason;
  titleHi: string;
  crops: { slug: string; nameHi: string }[];
}

export type Card = PriceCard | NoPriceCard | ChooseCropCard;

export type Screen = "price" | "choose_crop";

/** One timed step of a turn, for the /admin trace. Stored with the turn, never sent to the farmer. */
export interface TraceStep {
  step: string;
  ms: number;
  detail?: string;
}

export interface TurnResponse {
  turnId: string;
  transcript?: string;
  screen: Screen;
  card: Card;
  /** Speech must make sense with no screen (rule 14). `audioUrl` is null when synthesis failed. */
  speech: { text: string; audioUrl: string | null };
  nextActions: { label: string; action: string }[];
}
