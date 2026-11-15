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
}

/** No real price exists: the app says so and never shows a sample (CLAUDE.md rule 4). */
export interface NoPriceCard {
  kind: "no_price";
  crop: { slug: string; nameHi: string };
}

export type Card = PriceCard | NoPriceCard;

/** One timed step of a turn, for the /admin trace. Stored with the turn, never sent to the farmer. */
export interface TraceStep {
  step: string;
  ms: number;
  detail?: string;
}

export interface TurnResponse {
  turnId: string;
  transcript?: string;
  screen: "price";
  card: Card;
  /** Speech must make sense with no screen (rule 14). Audio arrives in Phase 1. */
  speech: { text: string; audioUrl: string | null };
  nextActions: { label: string; action: string }[];
}
