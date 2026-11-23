import { istDate } from "../domain/dates";
import { FARMER_NOTICE_VERSION, checkFarmerChoices, type FarmerField } from "../domain/farmer";
import { parseIndianMobile } from "../domain/phone";
import type { AgentReply } from "../ports/agentCallRepo";
import type { CallerDirectory } from "../ports/callerDirectory";
import { CallNotPlacedError, type CallPlacer } from "../ports/callPlacer";
import type { Clock } from "../ports/clock";
import type { ConsentRepo } from "../ports/consentRepo";
import type { FarmerRepo } from "../ports/farmerRepo";
import type { FarmerTokens } from "../ports/farmerTokens";
import type { IdGenerator } from "../ports/idGenerator";
import type { Logger } from "../ports/logger";
import type { PhoneConfirmationRepo } from "../ports/phoneConfirmationRepo";
import type { PhoneVault } from "../ports/phoneVault";
import type { ProfileChoicesRepo } from "../ports/profileChoicesRepo";
import type { RateLimiter } from "../ports/rateLimiter";
import type { UnitOfWork } from "../ports/unitOfWork";
import { agentSay } from "../replies/agentReplies";
import { confirmationAnswerOf } from "../understanding/rules";
import type { AgentCall } from "./agentCaller";

/**
 * A farmer registers on the website (D48 c, walkthrough B-5): the number on the digit keypad, the
 * village and crops by taps, the notice agreed by a tick. The number is then confirmed by the agent
 * calling it and the farmer saying yes on that call (`confirm_phone`); no SMS code, no password.
 * Only then is the farmer's record written and the browser given the farmer's cookie.
 */

export type WebFarmerTx = { farmers: FarmerRepo; consents: ConsentRepo; confirmations: PhoneConfirmationRepo };

export interface FarmerByWebDeps {
  vault: PhoneVault;
  callers: CallerDirectory;
  choices: ProfileChoicesRepo;
  confirmations: PhoneConfirmationRepo;
  calls: CallPlacer;
  limiter: RateLimiter;
  tokens: FarmerTokens;
  uow: UnitOfWork<WebFarmerTx>;
  ids: IdGenerator;
  clock: Clock;
  logger: Logger;
  /** How long the agent's call may take to be answered and confirmed. */
  confirmTtlMs: number;
  /** Confirmation calls to one number per hour, and outbound calls for everyone per day (docs/06 Part B: spend). */
  perNumberPerHour: number;
  outboundPerDay: number;
  /** Registrations one sender may start per hour, whatever the numbers. */
  perSenderPerHour: number;
  cookieMaxAgeS: number;
}

export type StartInput = { phone: string; villageId: number; cropIds: number[]; agreed: boolean };
/** Who is asking, as an opaque key (a hash of the address the request came from), for the per-sender cap. */
export type Requester = { key: string };
export type StartResult =
  | { kind: "invalid"; fields: FarmerField[] }
  | { kind: "number_is_staff" }
  | { kind: "too_many" }
  | { kind: "call_failed" }
  | { kind: "calling"; id: string; expiresAt: string };

export async function startWebRegistration(deps: FarmerByWebDeps, input: StartInput, from: Requester): Promise<StartResult> {
  const phone = parseIndianMobile(input.phone);
  const lists = await deps.choices.lists();
  const fields = checkFarmerChoices(input, { villageIds: new Set(lists.villages.map((v) => v.id)), cropIds: new Set(lists.crops.map((c) => c.id)) });
  if (!phone) fields.unshift("phone");
  if (!input.agreed) fields.push("agreed");
  if (fields.length || !phone) return { kind: "invalid", fields };

  const hash = deps.vault.hash(phone);
  const caller = await deps.callers.byPhoneHash(hash);
  if (caller.kind === "buyer" || caller.kind === "partner") return { kind: "number_is_staff" };

  const now = deps.clock.now();
  const hourStart = new Date(Math.floor(now.getTime() / 3_600_000) * 3_600_000).toISOString();
  const [sent, [bySender]] = await Promise.all([
    deps.confirmations.countSince(hash, new Date(now.getTime() - 3_600_000).toISOString()),
    deps.limiter.hit([`farmer-register:${from.key}`], hourStart),
  ]);
  if (sent >= deps.perNumberPerHour || (bySender ?? 0) > deps.perSenderPerHour) return { kind: "too_many" };
  // Only a request that will place a call counts against the day's outbound budget.
  const [today] = await deps.limiter.hit([`agent-outbound:${istDate(now)}`], `${istDate(now)}T00:00:00.000Z`);
  if ((today ?? 0) > deps.outboundPerDay) return { kind: "too_many" };

  const id = deps.ids.uuid();
  const expiresAt = new Date(now.getTime() + deps.confirmTtlMs).toISOString();
  await deps.confirmations.create({
    id,
    phone: deps.vault.seal(phone),
    registration: { villageId: input.villageId, cropIds: [...new Set(input.cropIds)].sort((a, b) => a - b), noticeVersion: FARMER_NOTICE_VERSION },
    expiresAt,
    createdAt: now.toISOString(),
  });
  try {
    // The vendor call is outside any transaction (docs/12 §4.3).
    const { attemptId } = await deps.calls.placeCall(phone, "confirm_phone", { confirmation_id: id });
    await deps.confirmations.setAttempt(id, attemptId);
    return { kind: "calling", id, expiresAt };
  } catch (error) {
    if (!(error instanceof CallNotPlacedError)) deps.logger.error("confirmation call failed", { error: error instanceof Error ? error.name : "error" });
    await deps.confirmations.fail(id);
    return { kind: "call_failed" };
  }
}

export type StatusResult =
  | { kind: "not_found" }
  | { kind: "calling" | "failed" | "expired"; expiresAt: string }
  | { kind: "confirmed"; cookie: string; maxAgeS: number };

/** Polled by the page; on `confirmed` the route sets the farmer's cookie. */
export async function webRegistrationStatus(deps: Pick<FarmerByWebDeps, "confirmations" | "tokens" | "clock" | "cookieMaxAgeS">, id: string): Promise<StatusResult> {
  const now = deps.clock.now();
  const row = await deps.confirmations.byId(id, now.toISOString());
  if (!row) return { kind: "not_found" };
  if (row.status !== "confirmed" || !row.farmerId) return { kind: row.status === "confirmed" ? "failed" : row.status, expiresAt: row.expiresAt };
  const until = new Date(now.getTime() + deps.cookieMaxAgeS * 1_000).toISOString();
  return { kind: "confirmed", cookie: deps.tokens.issue(row.farmerId, until), maxAgeS: deps.cookieMaxAgeS };
}

class NotCallingError extends Error {}

/** `confirm_phone`, on the agent's call to the number: the farmer's yes writes their record and consent. */
export async function confirmPhoneByCall(
  deps: Pick<FarmerByWebDeps, "confirmations" | "uow" | "ids" | "clock" | "vault">,
  call: AgentCall,
  input: { confirmationId: string; answer: string },
): Promise<AgentReply> {
  const now = deps.clock.now().toISOString();
  const row = await deps.confirmations.byId(input.confirmationId, now);
  // Bound to the number being confirmed: a call that carries another caller number cannot confirm it.
  if (row && call.caller && deps.vault.hash(call.caller) !== row.phoneHash) return { ok: false, say: agentSay.phoneConfirmationGone(), data: { reason: "other_number" } };
  // Asked again after a yes that was saved (a repeat, or a reply that came back late): the same answer.
  if (row?.status === "confirmed" && confirmationAnswerOf(input.answer) === "yes") return { ok: true, say: agentSay.phoneConfirmed(), data: { confirmed: true } };
  if (!row || row.status !== "calling") return { ok: false, say: agentSay.phoneConfirmationGone(), data: { reason: "not_calling" } };

  const answer = confirmationAnswerOf(input.answer);
  if (answer === null) return { ok: false, say: agentSay.answerUnclear(), data: { reason: "answer_unclear" } };
  if (answer === "no") {
    await deps.confirmations.fail(row.id);
    return { ok: true, say: agentSay.phoneNotConfirmed(), data: { confirmed: false } };
  }

  try {
    await deps.uow.run(async (tx) => {
      const existing = await tx.farmers.byPhoneHash(row.phoneHash);
      const farmer = await tx.farmers.upsert({
        id: existing?.id ?? deps.ids.uuid(),
        phone: { ciphertext: row.phoneCiphertext, hash: row.phoneHash },
        villageId: row.registration.villageId,
        cropIds: row.registration.cropIds,
        nameSpoken: existing?.nameSpoken ?? null,
        createdVia: existing?.createdVia ?? "web",
        verifiedVia: "agent_call",
        createdAt: existing?.createdAt ?? now,
      });
      // The consent is the website tick; the call only proves the number is theirs.
      await tx.consents.record({ subjectKind: "farmer", subjectId: farmer.id, noticeVersion: row.registration.noticeVersion, channel: "web", callInteractionId: call.interactionId, givenAt: row.createdAt });
      if (!(await tx.confirmations.confirm(row.id, farmer.id, now))) throw new NotCallingError();
    });
  } catch (error) {
    if (error instanceof NotCallingError) return { ok: false, say: agentSay.phoneConfirmationGone(), data: { reason: "not_calling" } };
    throw error;
  }
  return { ok: true, say: agentSay.phoneConfirmed(), data: { confirmed: true } };
}
