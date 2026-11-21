import { checkOffer, validUntil, type Offer, type OfferField, type OfferInput } from "../domain/offer";
import type { Clock } from "../ports/clock";
import type { IdGenerator } from "../ports/idGenerator";
import { OfferClashError, type OfferRepo } from "../ports/offerRepo";
import type { ProfileChoicesRepo } from "../ports/profileChoicesRepo";
import type { StaffIdentity } from "../ports/staffIdentity";
import type { BuyerRepo, StoredBuyer } from "../ports/staffRepos";
import type { UnitOfWork } from "../ports/unitOfWork";

/**
 * A buyer's offers and availability on the website (D48 e, f; docs/07 B2). Only an approved buyer
 * may post: nothing a buyer does reaches a farmer before an admin has approved them. A changed offer
 * is a new row; the old one is marked replaced in the same transaction.
 */

export interface BuyerOfferDeps {
  identity: StaffIdentity;
  buyers: BuyerRepo;
  offers: OfferRepo;
  choices: ProfileChoicesRepo;
  uow: UnitOfWork<{ offers: OfferRepo }>;
  ids: IdGenerator;
  clock: Clock;
}

type Gate = { kind: "signed_out" } | { kind: "not_buyer" } | { kind: "not_approved" };

export type MyOffers = Gate | { kind: "listed"; available: boolean; offers: Offer[] };
export type SaveOfferResult = Gate | { kind: "saved"; offer: Offer } | { kind: "invalid"; fields: OfferField[] };
export type WithdrawResult = Gate | { kind: "withdrawn" } | { kind: "not_found" };
export type AvailabilityResult = Gate | { kind: "set"; available: boolean };

async function approvedBuyer(deps: Pick<BuyerOfferDeps, "identity" | "buyers">): Promise<Gate | { kind: "ok"; buyer: StoredBuyer }> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };
  const buyer = await deps.buyers.byUser(actor.userId);
  if (!buyer) return { kind: "not_buyer" };
  if (buyer.status !== "approved") return { kind: "not_approved" };
  return { kind: "ok", buyer };
}

export async function myOffers(deps: BuyerOfferDeps): Promise<MyOffers> {
  const gate = await approvedBuyer(deps);
  if (gate.kind !== "ok") return gate;
  return { kind: "listed", available: gate.buyer.available, offers: await deps.offers.liveForBuyer(gate.buyer.id, deps.clock.now().toISOString()) };
}

export async function saveOffer(deps: BuyerOfferDeps, input: OfferInput): Promise<SaveOfferResult> {
  const gate = await approvedBuyer(deps);
  if (gate.kind !== "ok") return gate;
  const { crops, villages } = await deps.choices.lists();
  // Only the crops on the buyer's approved profile: the admin approved them for those.
  const ownCrops = new Set(crops.map((c) => c.id).filter((id) => gate.buyer.cropIds.includes(id)));
  const checked = checkOffer(input, { cropIds: ownCrops, villageIds: new Set(villages.map((v) => v.id)) });
  if (!checked.ok) return { kind: "invalid", fields: checked.fields };

  const now = deps.clock.now();
  const { validFor, ...terms } = checked.value;
  const write = () =>
    deps.uow.run(async (tx) => {
      await tx.offers.retireLive(gate.buyer.id, terms.cropId);
      return tx.offers.insert({
        ...terms,
        id: deps.ids.uuid(),
        buyerId: gate.buyer.id,
        validUntil: validUntil(now, validFor).toISOString(),
        setVia: "web",
        setCallInteractionId: null,
        createdAt: now.toISOString(),
      });
    });
  // Two saves at once (a double tap, a retried request): the second meets the first's live row; once more retires it.
  const offer = await write().catch((error: unknown) => {
    if (error instanceof OfferClashError) return write();
    throw error;
  });
  return { kind: "saved", offer };
}

export async function withdrawOffer(deps: BuyerOfferDeps, offerId: string): Promise<WithdrawResult> {
  const gate = await approvedBuyer(deps);
  if (gate.kind !== "ok") return gate;
  return (await deps.offers.withdraw(gate.buyer.id, offerId)) ? { kind: "withdrawn" } : { kind: "not_found" };
}

export async function setAvailability(deps: BuyerOfferDeps, available: boolean): Promise<AvailabilityResult> {
  const gate = await approvedBuyer(deps);
  if (gate.kind !== "ok") return gate;
  await deps.buyers.setAvailability(gate.buyer.userId, available, deps.clock.now().toISOString());
  return { kind: "set", available };
}
