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
   * One statement. The crop, and the price to tell a farmer in this village on `asOf`, freshest
   * first (D45): the newest price dated `asOf` or earlier from any market linked to the village.
   * Ties: nearer market first, then the feed before a field report on the same day. How old the
   * price is, is said with it (`renderPrice`).
   * `quote` is null when no real price exists; the result is null when the crop is unknown.
   * Phase 2 ranks markets by money in hand; this is the single-answer lookup for "what's the price".
   */
  latestForVillage(
    cropSlug: string,
    villageId: number | null,
    asOf: IsoDate,
  ): Promise<{ crop: CropInfo; quote: PriceQuote | null } | null>;

  /**
   * One statement. The same answer as `latestForVillage`, for a village named by its slug (the
   * landing page's live price, which has no session); an unknown slug gives a null quote.
   */
  latestForVillageSlug(
    cropSlug: string,
    villageSlug: string,
    asOf: IsoDate,
  ): Promise<{ crop: CropInfo; quote: PriceQuote | null } | null>;

  /**
   * One statement. For each `asOf` date, every village and crop that has a real price, with
   * exactly the quote `latestForVillage` gives for that pair; pairs without a price are left out.
   * Used to speak the price sentences ahead of time, after each refresh.
   */
  latestForEveryVillage(asOfDates: IsoDate[]): Promise<VillageQuote[]>;

  /**
   * One statement. For a village named by its slug: the crop and day, dated `since` or later, on
   * which the most markets linked to the village reported a feed price (at least two; the newest
   * day on a tie), with each of those markets' price that day, highest first, then nearest.
   * Null when no two markets reported the same crop on the same day. The landing page's mandi
   * comparison reads it (D44, D46).
   */
  sameDayPricesForVillageSlug(villageSlug: string, since: IsoDate): Promise<{ crop: CropInfo; priceDate: IsoDate; quotes: PriceQuote[] } | null>;
}

export interface VillageQuote {
  asOf: IsoDate;
  villageId: number;
  crop: CropInfo;
  quote: PriceQuote;
}
