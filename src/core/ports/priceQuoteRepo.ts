import type { IsoDate } from "../domain/dates";
import type { PriceSourceKind } from "../domain/price";

export interface CropInfo {
  id: number;
  slug: string;
  nameHi: string;
  unitDisplay: "kg" | "quintal";
}

export interface PriceQuote {
  market: { slug: string; nameHi: string };
  roadKm: number;
  priceDate: IsoDate;
  minPaisePerQtl: number;
  maxPaisePerQtl: number;
  modalPaisePerQtl: number;
  source: PriceSourceKind;
}

export interface PriceQuoteRepo {
  /**
   * One statement. The crop, and the freshest real price among the markets linked to the
   * village (nearest market on ties; the feed before a field report on the same day).
   * `quote` is null when no real price exists; the result is null when the crop is unknown.
   */
  latestForVillage(cropSlug: string, villageId: number | null): Promise<{ crop: CropInfo; quote: PriceQuote | null } | null>;
}
