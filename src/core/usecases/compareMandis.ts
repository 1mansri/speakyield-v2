import { addDays, istDate, type IsoDate } from "../domain/dates";
import type { PriceSourceKind } from "../domain/price";
import type { Clock } from "../ports/clock";
import type { PriceQuoteRepo } from "../ports/priceQuoteRepo";
import { rupeesText } from "../replies/priceReply";

export interface CompareMandisDeps {
  quotes: PriceQuoteRepo;
  clock: Clock;
  /** Only prices from this many days back are compared. */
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

export type MandiComparison = { crop: { slug: string; nameHi: string; unit: "kg" | "quintal" }; mandis: MandiPrice[] } | null;

/**
 * The landing page's mandi comparison (D44): one crop's newest price at each mandi near a village
 * from the last `windowDays`, freshest first (D45), from the same feed the app uses, each with its
 * own date and source. Read only, one statement.
 * Not yet the "money in hand" comparison (transport and fees), which is being built; the page says so.
 */
export async function compareMandis(deps: CompareMandisDeps, input: { cropSlug: string; villageSlug: string }): Promise<MandiComparison> {
  const since = addDays(istDate(deps.clock.now()), -deps.windowDays);
  const found = await deps.quotes.latestPerMarketForVillageSlug(input.cropSlug, input.villageSlug, since);
  if (!found) return null;
  const perKg = found.crop.unitDisplay === "kg";
  return {
    crop: { slug: found.crop.slug, nameHi: found.crop.nameHi, unit: found.crop.unitDisplay },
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
