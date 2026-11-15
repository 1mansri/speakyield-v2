import type { IsoDate } from "./dates";

export type PriceSourceKind = "agmarknet" | "field_report";

/** One row as reported by the mandi feed. Prices are rupees per quintal (Agmarknet convention). */
export interface RawPrice {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  arrivalDate: IsoDate;
  minRsPerQtl: number;
  maxRsPerQtl: number;
  modalRsPerQtl: number;
  /** Which feed resource the row came from. */
  resource: string;
}

/** A price as stored: integer paise per quintal, always with its source and date. */
export interface PriceRow {
  cropId: number;
  marketId: number;
  priceDate: IsoDate;
  minPaisePerQtl: number;
  maxPaisePerQtl: number;
  modalPaisePerQtl: number;
  source: PriceSourceKind;
  sourceRef: string;
  /** ISO instant. */
  fetchedAt: string;
}

export const rupeesToPaise = (rupees: number): number => Math.round(rupees * 100);
