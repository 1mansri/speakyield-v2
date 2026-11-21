import { checkOffer, validUntil, type CheckedOffer, type Validity } from "../domain/offer";
import type { AgentReply } from "../ports/agentCallRepo";
import type { ConfirmationRepo } from "../ports/confirmationRepo";
import type { IdGenerator } from "../ports/idGenerator";
import { OfferClashError, type OfferRepo } from "../ports/offerRepo";
import type { BuyerRepo } from "../ports/staffRepos";
import type { UnitOfWork } from "../ports/unitOfWork";
import { agentSay } from "../replies/agentReplies";
import { parsePriceChange, parseValidity } from "../understanding/priceChange";
import { answerOf } from "../understanding/rules";
import { cropsIn, identify, type AgentCall, type AgentReadDeps } from "./agentCaller";

/**
 * A buyer changes an offer by talking to the agent (D49 b, walkthrough B-3). The buyer's words
 * arrive as said; our code works out the new price, refuses a change of more than the cap at once,
 * and keeps the result behind a short-lived token. Nothing is saved until the token comes back
 * with the buyer's yes. The new row records the call it was set on, so `/buyer` can show it with a
 * "not me" button (docs/06 Part B: a spoofed caller number).
 */

export type BuyerCallTx = { offers: OfferRepo; confirmations: ConfirmationRepo };

export interface BuyerByCallDeps extends AgentReadDeps {
  offers: OfferRepo;
  confirmations: ConfirmationRepo;
  buyers: BuyerRepo;
  uow: UnitOfWork<BuyerCallTx>;
  ids: IdGenerator;
  /** How long a read-back stays good. */
  confirmTtlMs: number;
  /** The largest change at once, in basis points of the current price (2,000 = 20%). */
  maxChangeBps: number;
}

type Terms = Omit<CheckedOffer, "validFor">;

/** Thrown inside the transaction so a read-back that ran out is rolled back and its token stays unused. */
class RanOutError extends Error {}
type ChangePayload = { terms: Terms; validUntil: string; oldPaisePerQtl: number; cropNameHi: string; unit: "kg" | "quintal" };

const perUnit = (paisePerQtl: number, unit: "kg" | "quintal") => (unit === "kg" ? Math.round(paisePerQtl / 100) : paisePerQtl);

async function approvedBuyer(deps: BuyerByCallDeps, call: AgentCall) {
  const caller = await identify(deps, call);
  return caller.kind === "buyer" && caller.buyer.status === "approved" ? caller.buyer : null;
}

/** `propose_offer_change`: the read-back and its token; nothing is saved. */
export async function proposeOfferChange(deps: BuyerByCallDeps, call: AgentCall, words: { crop: string; change: string; validity?: string }): Promise<AgentReply> {
  const [buyer, lists] = await Promise.all([approvedBuyer(deps, call), deps.choices.lists()]);
  if (!buyer) return { ok: false, say: agentSay.notApprovedBuyer(), data: { reason: "not_approved_buyer" } };

  const [crop] = await cropsIn(deps, lists, words.crop);
  if (!crop) return { ok: false, say: agentSay.unknownCrop(lists.crops.filter((c) => buyer.cropIds.includes(c.id)).map((c) => c.nameHi)), data: { reason: "unknown_crop" } };
  if (!buyer.cropIds.includes(crop.id)) return { ok: false, say: agentSay.notYourCrop(crop.nameHi), data: { reason: "not_your_crop" } };

  const change = parsePriceChange(words.change);
  if (!change) return { ok: false, say: agentSay.changeNotUnderstood(), data: { reason: "change_not_understood" } };
  const base = await deps.offers.latestForBuyerCrop(buyer.id, crop.id);
  if (!base) return { ok: false, say: agentSay.noOfferYet(crop.nameHi), data: { reason: "no_offer_yet" } };

  // The amount said is per the unit said with it, else per the crop's own unit; offers are kept per quintal.
  const amount = change.paise * ((change.unit ?? crop.unitDisplay) === "kg" ? 100 : 1);
  const old = base.pricePaisePerQtl;
  const price = change.kind === "set" ? amount : change.kind === "up" ? old + amount : old - amount;
  if (price <= 0 || Math.abs(price - old) * 10_000 > old * deps.maxChangeBps) {
    return { ok: false, say: agentSay.changeTooBig(), data: { reason: "change_too_big" } };
  }

  const now = deps.clock.now();
  const said: Validity | null = words.validity ? parseValidity(words.validity) : null;
  const until = said ? validUntil(now, said) : base.status === "live" && base.validUntil > now.toISOString() ? new Date(base.validUntil) : validUntil(now, "today");
  const checked = checkOffer(
    {
      cropId: base.cropId,
      pricePaisePerQtl: price,
      deductions: base.deductions,
      minKg: base.minKg,
      maxKg: base.maxKg,
      pickupVillageIds: base.pickupVillageIds,
      buyerCollects: base.buyerCollects,
      validFor: said ?? "today",
    },
    { cropIds: new Set(buyer.cropIds), villageIds: new Set(lists.villages.map((v) => v.id)) },
  );
  if (!checked.ok) return { ok: false, say: agentSay.changeInvalid(), data: { reason: "change_invalid" } };

  const { validFor: _validFor, ...terms } = checked.value;
  const payload: ChangePayload = { terms, validUntil: until.toISOString(), oldPaisePerQtl: old, cropNameHi: crop.nameHi, unit: crop.unitDisplay };
  // An offer that ran out or was taken down is said as the last price, never as the current one (rule 4).
  const baseLive = base.status === "live" && base.validUntil > now.toISOString();
  const token = deps.ids.secureId();
  await deps.confirmations.create({
    token,
    kind: "offer_change",
    actorKind: "buyer",
    actorId: buyer.id,
    payload: payload as unknown as Record<string, unknown>,
    expiresAt: new Date(now.getTime() + deps.confirmTtlMs).toISOString(),
  });
  return {
    ok: true,
    say: agentSay.readBack({ cropName: crop.nameHi, unit: crop.unitDisplay, newPaise: perUnit(price, crop.unitDisplay), oldPaise: perUnit(old, crop.unitDisplay), oldLive: baseLive, validUntil: payload.validUntil }),
    data: { token, crop: crop.slug },
  };
}

/** `confirm_offer_change`: the token and the buyer's answer; saves on a yes, once however often it arrives. */
export async function confirmOfferChange(deps: BuyerByCallDeps, call: AgentCall, input: { token: string; answer: string }): Promise<AgentReply> {
  const buyer = await approvedBuyer(deps, call);
  if (!buyer) return { ok: false, say: agentSay.notApprovedBuyer(), data: { reason: "not_approved_buyer" } };
  const answer = answerOf(input.answer);
  if (answer === "no") return { ok: true, say: agentSay.changeCancelled(), data: { saved: false } };
  if (answer !== "yes") return { ok: false, say: agentSay.answerUnclear(), data: { reason: "answer_unclear" } };

  const now = deps.clock.now().toISOString();
  const write = () =>
    deps.uow.run(async (tx) => {
      const used = await tx.confirmations.use(input.token, buyer.id, now);
      if (used.status !== "fresh" && used.status !== "used") return null;
      const p = used.payload as unknown as ChangePayload;
      if (used.status === "fresh") {
        if (p.validUntil <= now) throw new RanOutError();
        await tx.offers.retireLive(buyer.id, p.terms.cropId);
        await tx.offers.insert({ ...p.terms, id: deps.ids.uuid(), buyerId: buyer.id, validUntil: p.validUntil, setVia: "call", setCallInteractionId: call.interactionId, createdAt: now });
      }
      return p;
    });
  // A website save of the same crop at the same moment: once more retires it (as on the website).
  const saved = await write()
    .catch((error: unknown) => {
      if (error instanceof OfferClashError) return write();
      throw error;
    })
    .catch((error: unknown) => {
      if (error instanceof RanOutError) return null;
      throw error;
    });
  if (!saved) return { ok: false, say: agentSay.confirmationExpired(), data: { reason: "expired" } };
  return {
    ok: true,
    say: agentSay.changeSaved({ cropName: saved.cropNameHi, unit: saved.unit, newPaise: perUnit(saved.terms.pricePaisePerQtl, saved.unit), validUntil: saved.validUntil }),
    data: { saved: true },
  };
}

/** `set_availability`: whether the agent calls this buyer about a sale (D48 f). */
export async function setAvailabilityByCall(deps: BuyerByCallDeps, call: AgentCall, input: { state: "on" | "off" }): Promise<AgentReply> {
  const buyer = await approvedBuyer(deps, call);
  if (!buyer) return { ok: false, say: agentSay.notApprovedBuyer(), data: { reason: "not_approved_buyer" } };
  const on = input.state === "on";
  await deps.buyers.setAvailability(buyer.userId, on, deps.clock.now().toISOString());
  return { ok: true, say: on ? agentSay.availableOn() : agentSay.availableOff(), data: { available: on } };
}
