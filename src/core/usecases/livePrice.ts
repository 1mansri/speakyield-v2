import { addDays, istDate, type IsoDate } from "../domain/dates";
import type { Clock } from "../ports/clock";
import type { PriceQuoteRepo } from "../ports/priceQuoteRepo";
import { renderPrice } from "../replies/priceReply";
import type { NoPriceCard, PriceCard } from "../replies/turnResponse";

export interface LivePriceDeps {
  quotes: PriceQuoteRepo;
  clock: Clock;
  staleAfterDays: number;
}

/**
 * One crop's real price, exactly as the farmer app would tell it in one village, for the landing
 * page's live proof (docs/10 section 6). Read only: no session, no turn, no speech. One statement.
 * `unknown_crop` means the crop is not in the catalog; a missing price is `no_price`, never a sample.
 */
export type LivePrice =
  | { kind: "price"; card: PriceCard; marketNameEn: string; today: IsoDate }
  | { kind: "no_price"; card: NoPriceCard; today: IsoDate }
  | { kind: "unknown_crop" };

export async function livePrice(deps: LivePriceDeps, input: { cropSlug: string; villageSlug: string }): Promise<LivePrice> {
  const today = istDate(deps.clock.now());
  const found = await deps.quotes.latestForVillageSlug(input.cropSlug, input.villageSlug, addDays(today, -deps.staleAfterDays));
  if (!found) return { kind: "unknown_crop" };
  const { card } = renderPrice({ crop: found.crop, quote: found.quote, today, staleAfterDays: deps.staleAfterDays });
  if (card.kind === "price" && found.quote) return { kind: "price", card, marketNameEn: found.quote.market.nameEn, today };
  if (card.kind === "no_price") return { kind: "no_price", card, today };
  return { kind: "unknown_crop" };
}
