import { FARMER_CALL_NOTICE_HI, FARMER_NOTICE_VERSION, cleanSpokenName } from "../domain/farmer";
import type { AgentCallRepo, AgentReply } from "../ports/agentCallRepo";
import type { ConsentRepo } from "../ports/consentRepo";
import type { FarmerRepo } from "../ports/farmerRepo";
import type { IdGenerator } from "../ports/idGenerator";
import type { PhoneVault } from "../ports/phoneVault";
import type { UnitOfWork } from "../ports/unitOfWork";
import { agentSay } from "../replies/agentReplies";
import { answerOf } from "../understanding/rules";
import { cropsIn, identify, villageIn, type AgentCall, type AgentReadDeps } from "./agentCaller";

/**
 * `register_farmer` (D48 c, walkthrough B-1 step 3): a caller becomes a registered farmer by their
 * own number, the village and crops they name, and a spoken yes to the notice. The notice comes
 * from this tool, so what was read is the versioned text; the yes is recorded as a consent with
 * the call's id. Safe to repeat: the number is the key.
 */

export type FarmerTx = { farmers: FarmerRepo; consents: ConsentRepo };

export interface FarmerByCallDeps extends AgentReadDeps {
  vault: PhoneVault;
  uow: UnitOfWork<FarmerTx>;
  ids: IdGenerator;
  /** This call's earlier tool replies: the yes counts only once the notice was given on this call. */
  calls: Pick<AgentCallRepo, "saysFor">;
}

export async function registerFarmerByCall(
  deps: FarmerByCallDeps,
  call: AgentCall,
  words: { village: string; crops: string; name?: string; consent?: string },
): Promise<AgentReply> {
  if (!call.caller) return { ok: false, say: agentSay.noCallerNumber(), data: { reason: "no_caller_number" } };
  const phone = call.caller;
  const [caller, lists] = await Promise.all([identify(deps, call), deps.choices.lists()]);
  if (caller.kind === "buyer" || caller.kind === "partner") return { ok: false, say: agentSay.numberIsStaff(), data: { reason: "number_is_staff" } };

  const village = villageIn(lists, words.village);
  if (!village) return { ok: false, say: agentSay.unknownVillage(lists.villages.map((v) => v.nameHi)), data: { reason: "unknown_village" } };
  const crops = await cropsIn(deps, lists, words.crops);
  if (crops.length === 0) return { ok: false, say: agentSay.askCrops(lists.crops.slice(0, 3).map((c) => c.nameHi)), data: { reason: "no_crops" } };

  const answer = answerOf(words.consent ?? "");
  if (answer === "no") return { ok: false, say: agentSay.noConsent(), data: { reason: "no_consent" } };
  // No yes yet, or a yes to something else: this reply carries the notice; the agent reads it, asks,
  // and calls again with the answer. What was agreed to is then the versioned text this call gave.
  const noticeGiven = answer === "yes" && (await deps.calls.saysFor(call.interactionId)).some((say) => say.includes(FARMER_CALL_NOTICE_HI));
  if (!noticeGiven) return { ok: false, say: agentSay.askConsent(), data: { reason: "needs_consent" } };

  const now = deps.clock.now().toISOString();
  const sealed = deps.vault.seal(phone);
  const existing = caller.kind === "farmer" ? caller.farmer : null;
  await deps.uow.run(async (tx) => {
    const saved = await tx.farmers.upsert({
      id: existing?.id ?? deps.ids.uuid(),
      phone: sealed,
      villageId: village.id,
      cropIds: crops.map((c) => c.id),
      nameSpoken: cleanSpokenName(words.name) ?? existing?.nameSpoken ?? null,
      createdVia: existing?.createdVia ?? "call",
      verifiedVia: "caller_id",
      createdAt: existing?.createdAt ?? now,
    });
    await tx.consents.record({
      subjectKind: "farmer",
      subjectId: saved.id,
      noticeVersion: FARMER_NOTICE_VERSION,
      channel: "call",
      callInteractionId: call.interactionId,
      givenAt: now,
    });

  });
  return {
    ok: true,
    say: agentSay.farmerRegistered(village.nameHi, crops.map((c) => c.nameHi)),
    data: { registered: true, role: "farmer" },
  };
}
