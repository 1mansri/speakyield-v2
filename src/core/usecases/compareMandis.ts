import { addDays, istDate, type IsoDate } from "../domain/dates";
import type { PriceSourceKind } from "../domain/price";
import type { Clock } from "../ports/clock";
import type { PriceQuoteRepo } from "../ports/priceQuoteRepo";
import { rupeesText } from "../replies/priceReply";

export interface CompareMandisDeps {
  quotes: PriceQuoteRepo;
  clock: Clock;
  /** The comparison looks this many days back for a day on which several mandis reported. */
  windowDays: number;
}

export interface MandiPrice {
  market: { slug: string; nameHi: string; nameEn: string };
  /** In the unit the farmer thinks in for this crop, rounded as the app shows it. */
  rupees: number;
  priceText: string;
  priceDate: IsoDate;
  source: PriceSourceKind;
}

export type MandiComparison = {
  crop: { slug: string; nameHi: string; unit: "kg" | "quintal" };
  /** Every mandi's price below is from this one day. */
  priceDate: IsoDate;
  mandis: MandiPrice[];
} | null;

/**
 * The landing page's mandi comparison (D44, D46): one crop's price at two or more mandis near a
 * village on the same day, from the same feed the app uses. The day and crop are the ones on which
 * the most nearby mandis reported in the last `windowDays` (the newest day on a tie), so the page
 * shows how far the same crop's price differs from mandi to mandi. Highest price first. Null when
 * no two mandis reported the same crop on one day. Read only, one statement.
 */
export async function compareMandis(deps: CompareMandisDeps, input: { villageSlug: string }): Promise<MandiComparison> {
  const since = addDays(istDate(deps.clock.now()), -deps.windowDays);
  const found = await deps.quotes.sameDayPricesForVillageSlug(input.villageSlug, since);
  if (!found) return null;
  const perKg = found.crop.unitDisplay === "kg";
  return {
    crop: { slug: found.crop.slug, nameHi: found.crop.nameHi, unit: found.crop.unitDisplay },
    priceDate: found.priceDate,
    mandis: found.quotes.map((q) => {
      const paise = perKg ? Math.round(q.modalPaisePerQtl / 100) : q.modalPaisePerQtl;
      const priceText = rupeesText(paise);
      return {
        market: { slug: q.market.slug, nameHi: q.market.nameHi, nameEn: q.market.nameEn },
        rupees: Number(priceText),
        priceText,
        priceDate: q.priceDate,
        source: q.source,
      };
    }),
  };
}
