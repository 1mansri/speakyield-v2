import type { Clock } from "../ports/clock";
import type { OfferRepo } from "../ports/offerRepo";

/** Marks every live offer past its time as expired (housekeeping; reads already ignore them). */
export async function expireOffers(deps: { offers: OfferRepo; clock: Clock }): Promise<{ expired: number }> {
  return { expired: await deps.offers.expire(deps.clock.now().toISOString()) };
}
