import type { Offer } from "../domain/offer";

export type OfferWrite = Omit<Offer, "status">;

/** A live offer as a farmer hears it: with the buyer's business name (D48 e, rule 4). */
export type VillageOffer = Offer & { buyerName: string };

/**
 * Buyers' offers (docs/04 Part B, B2). Every method is one statement. An offer is never changed in
 * place: a new price is a new row and the old one is marked `replaced`, so a deal can point to the
 * exact terms it was made on (B4). At most one `live` row per buyer and crop (a constraint).
 */
export interface OfferRepo {
  /** The buyer's live offers that have not run out at `now`, newest first. */
  liveForBuyer(buyerId: string, now: string): Promise<Offer[]>;
  /** Marks the buyer's live offer for this crop, if any, as replaced (inside the same transaction as `insert`). */
  retireLive(buyerId: string, cropId: number): Promise<void>;
  insert(offer: OfferWrite): Promise<Offer>;
  /** Withdraws one of the buyer's own offers; true also when it was already withdrawn (safe to repeat), false when there is no such offer or it ended otherwise. */
  withdraw(buyerId: string, offerId: string): Promise<boolean>;
  /**
   * Live offers for a crop that a farmer in this village may hear: from approved buyers only,
   * not run out at `now`, and with the village in their pickup area.
   */
  liveForVillage(cropSlug: string, villageId: number, now: string): Promise<VillageOffer[]>;
  /** Marks every live offer that ran out before `now` as expired; returns how many. Housekeeping only. */
  expire(now: string): Promise<number>;
  /**
   * The buyer's newest offer for the crop in any status but disowned: the base a price change by
   * call starts from, live or not (an offer ends at midnight, and a buyer calls the next morning).
   */
  latestForBuyerCrop(buyerId: string, cropId: number): Promise<Offer | null>;
  /**
   * The buyer says an offer set by call was not them (docs/06 Part B): withdrawn and marked for an
   * admin. True also when already disowned; false when it is not their offer set by call.
   */
  disown(buyerId: string, offerId: string, at: string): Promise<boolean>;
  /** The newest disowned offers, with the buyer's name, for `/admin`. */
  disowned(limit: number): Promise<DisownedOffer[]>;
}

export type DisownedOffer = Offer & { buyerName: string; disownedAt: string };

/** Thrown by `insert` when another live offer for the same buyer and crop was saved at the same moment. */
export class OfferClashError extends Error {
  constructor() {
    super("another live offer for this buyer and crop");
    this.name = "OfferClashError";
  }
}
