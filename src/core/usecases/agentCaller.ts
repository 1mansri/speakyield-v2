import { istDate } from "../domain/dates";
import type { IndianMobile } from "../domain/phone";
import type { AgentReply } from "../ports/agentCallRepo";
import type { Caller, CallerDirectory } from "../ports/callerDirectory";
import type { Clock } from "../ports/clock";
import type { CropLexicon } from "../ports/cropLexicon";
import type { OfferRepo } from "../ports/offerRepo";
import type { PhoneVault } from "../ports/phoneVault";
import type { PriceQuoteRepo } from "../ports/priceQuoteRepo";
import type { RateLimiter } from "../ports/rateLimiter";
import type { ProfileChoiceLists, ProfileChoicesRepo } from "../ports/profileChoicesRepo";
import { bestOffer } from "../pricing/offerNet";
import { agentSay, listHi } from "../replies/agentReplies";
import { renderPrice } from "../replies/priceReply";
import { prepareLexicon } from "../understanding/lexicon";
import { matchCrops, matchVillage } from "../understanding/village";

/**
 * The phone agent's first two tools (D49 d, docs/04 Part B): who is calling, and a crop's price.
 * Hearing a price never needs registering: an unknown number is a new farmer who may ask at once.
 */

/** What every tool knows about the call: Sarvam's interaction id and, on an inbound call, the caller's number. */
export interface AgentCall {
  interactionId: string;
  caller: IndianMobile | null;
}

export interface AgentReadDeps {
  vault: Pick<PhoneVault, "hash">;
  callers: CallerDirectory;
  choices: ProfileChoicesRepo;
  lexicon: CropLexicon;
  clock: Clock;
}

export async function identify(deps: Pick<AgentReadDeps, "vault" | "callers">, call: AgentCall): Promise<Caller> {
  return call.caller ? deps.callers.byPhoneHash(deps.vault.hash(call.caller)) : { kind: "unknown" };
}

/** The crops named in the words, as reference rows, in the order said. */
export async function cropsIn(deps: Pick<AgentReadDeps, "lexicon">, lists: ProfileChoiceLists, words: string) {
  // The crop's slug and English name match too ("phool gobhi", "cauliflower"), as a name can arrive in Latin.
  const latin = lists.crops.flatMap((c) => [{ cropSlug: c.slug, alias: c.slug.replace(/-/g, " ") }, { cropSlug: c.slug, alias: c.nameEn }]);
  const slugs = matchCrops(words, prepareLexicon([...(await deps.lexicon.entries()), ...latin]));
  return slugs.flatMap((s) => lists.crops.filter((c) => c.slug === s));
}

export const villageIn = (lists: ProfileChoiceLists, words: string) => {
  const id = matchVillage(words, lists.villages);
  return lists.villages.find((v) => v.id === id) ?? null;
};

/**
 * On-start hook (`caller_context`): the role and what the agent may use, saved into agent
 * variables before it speaks. No phone number in the reply.
 */
export async function callerContext(deps: AgentReadDeps, call: AgentCall, opts: { purpose?: string } = {}): Promise<AgentReply> {
  // Our call to confirm a number typed on the website: the greeting is the question, whoever answers.
  if (opts.purpose?.trim() === "confirm_phone") return { ok: true, say: agentSay.askPhoneConfirm(), data: { role: "confirm_phone", registered: false } };
  const caller = await identify(deps, call);
  switch (caller.kind) {
    case "farmer": {
      const lists = await deps.choices.lists();
      const village = lists.villages.find((v) => v.id === caller.farmer.villageId);
      const cropNames = lists.crops.filter((c) => caller.farmer.cropIds.includes(c.id)).map((c) => c.nameHi);
      return {
        ok: true,
        say: agentSay.greetFarmer(caller.farmer.nameSpoken),
        data: { role: "farmer", registered: true, village_name: village?.nameHi ?? null, crops: listHi(cropNames), caller_name: caller.farmer.nameSpoken },
      };
    }
    case "buyer":
      if (caller.buyer.status !== "approved") return { ok: true, say: agentSay.greetBlocked(), data: { role: "blocked", registered: true } };
      return {
        ok: true,
        say: agentSay.greetBuyer(caller.buyer.businessName),
        data: { role: "buyer", registered: true, buyer_name: caller.buyer.businessName, available: caller.buyer.available },
      };
    case "partner":
      if (caller.partner.status !== "approved") return { ok: true, say: agentSay.greetBlocked(), data: { role: "blocked", registered: true } };
      return { ok: true, say: agentSay.greetPartner(caller.partner.name), data: { role: "partner", registered: true } };
    case "unknown":
      return { ok: true, say: agentSay.greetNew(), data: { role: "farmer", registered: false } };
  }
}

export interface AgentPriceDeps extends AgentReadDeps {
  quotes: PriceQuoteRepo;
  offers: OfferRepo;
  staleAfterDays: number;
}

/**
 * `get_price`: the best live buyer offer for the caller's village and the freshest mandi price,
 * each with its source (rule 4), in the same sentences `/app` speaks. The crop and village arrive
 * as the caller's words; a registered farmer's village is known from their number.
 */
export async function agentPrice(deps: AgentPriceDeps, call: AgentCall, words: { crop: string; village?: string }): Promise<AgentReply> {
  const [caller, lists] = await Promise.all([identify(deps, call), deps.choices.lists()]);
  const [crop] = await cropsIn(deps, lists, words.crop);
  if (!crop) return { ok: false, say: agentSay.unknownCrop(lists.crops.map((c) => c.nameHi)), data: { reason: "unknown_crop" } };

  const said = words.village?.trim() ? villageIn(lists, words.village) : null;
  if (words.village?.trim() && !said) {
    return { ok: false, say: agentSay.unknownVillage(lists.villages.map((v) => v.nameHi)), data: { reason: "unknown_village" } };
  }
  const villageId = said?.id ?? (caller.kind === "farmer" ? caller.farmer.villageId : null);
  // Without a village there is no nearest mandi to read, and saying "no price" would be untrue.
  if (villageId === null) {
    return { ok: true, say: agentSay.askVillageForPrice(crop.nameHi), data: { crop: crop.slug, needs_village: true, village_known: false } };
  }

  const now = deps.clock.now();
  const [found, villageOffers] = await Promise.all([
    deps.quotes.latestForVillage(crop.slug, villageId, istDate(now)),
    deps.offers.liveForVillage(crop.slug, villageId, now.toISOString()),
  ]);
  if (!found) return { ok: false, say: agentSay.unknownCrop(lists.crops.map((c) => c.nameHi)), data: { reason: "unknown_crop" } };

  const offer = bestOffer(villageOffers);
  const { speech } = renderPrice({ crop: found.crop, quote: found.quote, today: istDate(now), staleAfterDays: deps.staleAfterDays, offer });
  return {
    ok: true,
    say: speech,
    data: { crop: crop.slug, has_offer: offer !== null, has_mandi_price: found.quote !== null, village_known: true },
  };
}

/**
 * Tool calls per minute for one caller's number and for everyone (docs/06 Part B: someone with the
 * token, or a loop in the agent). One statement. False: the tool answers with its failure line.
 */
export async function allowToolCall(
  deps: { limiter: RateLimiter; vault: Pick<PhoneVault, "hash">; clock: Clock; perCallerPerMinute: number; perMinute: number },
  call: AgentCall,
): Promise<boolean> {
  const now = deps.clock.now();
  const windowStart = new Date(Math.floor(now.getTime() / 60_000) * 60_000).toISOString();
  const keys = ["agent-tools"];
  if (call.caller) keys.push(`agent-tools:${deps.vault.hash(call.caller)}`);
  const [all, mine] = await deps.limiter.hit(keys, windowStart);
  return (all ?? 0) <= deps.perMinute && (mine ?? 0) <= deps.perCallerPerMinute;
}
