import type { IsoDate } from "../domain/dates";
import type { PriceSourceKind } from "../domain/price";

export interface CropInfo {
  id: number;
  slug: string;
  nameHi: string;
  unitDisplay: "kg" | "quintal";
}

export interface PriceQuote {
  /**
   * `nameHi` is written on the card; `spokenNameHi` is what the voice says (no brackets); `nameEn`
   * is for English pages (the landing page's live price), never for the farmer.
   */
  market: { slug: string; nameHi: string; spokenNameHi: string; nameEn: string };
  roadKm: number;
  priceDate: IsoDate;
  minPaisePerQtl: number;
  maxPaisePerQtl: number;
  modalPaisePerQtl: number;
  source: PriceSourceKind;
}

export interface PriceQuoteRepo {
  /**
   * One statement. The crop, and the price to tell a farmer in this village:
   * the nearest market that has a price dated `freshSince` or later (its newest one);
   * if no market has, the newest price from any market linked to the village.
   * Ties: nearer market first, then the feed before a field report on the same day.
   * `quote` is null when no real price exists; the result is null when the crop is unknown.
   * Phase 2 ranks markets by money in hand; this is the single-answer lookup for "what's the price".
   */
  latestForVillage(
    cropSlug: string,
    villageId: number | null,
    freshSince: IsoDate,
  ): Promise<{ crop: CropInfo; quote: PriceQuote | null } | null>;

  /**
   * One statement. The same answer as `latestForVillage`, for a village named by its slug (the
   * landing page's live price, which has no session); an unknown slug gives a null quote.
   */
  latestForVillageSlug(
    cropSlug: string,
    villageSlug: string,
    freshSince: IsoDate,
  ): Promise<{ crop: CropInfo; quote: PriceQuote | null } | null>;

  /**
   * One statement. For each `freshSince`, every village and crop that has a real price, with
   * exactly the quote `latestForVillage` gives for that pair; pairs without a price are left out.
   * Used to speak the price sentences ahead of time, after each refresh.
   */
  latestForEveryVillage(freshSinceDates: IsoDate[]): Promise<VillageQuote[]>;

  /**
   * One statement. For a village named by its slug: the newest price dated `freshSince` or later
   * at each market linked to the village, nearest market first (the feed before a field report on
   * the same day). Markets without such a price are left out; the result is null when the crop is
   * unknown. The landing page's mandi comparison (D44) reads it.
   */
  latestPerMarketForVillageSlug(cropSlug: string, villageSlug: string, freshSince: IsoDate): Promise<{ crop: CropInfo; quotes: PriceQuote[] } | null>;
}

export interface VillageQuote {
  freshSince: IsoDate;
  villageId: number;
  crop: CropInfo;
  quote: PriceQuote;
}
