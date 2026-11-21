import type { IndianMobile } from "../domain/phone";
import type { AgentCallRepo, CallWithTools, ToolCallLog } from "../ports/agentCallRepo";
import type { CallerDirectory } from "../ports/callerDirectory";
import type { Clock } from "../ports/clock";
import type { IdGenerator } from "../ports/idGenerator";
import type { DisownedOffer, OfferRepo } from "../ports/offerRepo";
import type { PhoneConfirmationRepo } from "../ports/phoneConfirmationRepo";
import type { PhoneVault } from "../ports/phoneVault";
import type { StaffIdentity } from "../ports/staffIdentity";
import type { BuyerRepo } from "../ports/staffRepos";
import { unbackedNumbers } from "../understanding/numbersSaid";

/**
 * After every call (D49 c): the post-call report is stored, and every number the agent said is
 * compared with the numbers in that call's tool replies. Mismatches are listed in `/admin`. Also
 * the buyer's "not me" for an offer set by call (docs/06 Part B), and the 30-day purge.
 */

/** One post-call report, as the webhook adapter reads it (vendor fields already checked). */
export interface CallReport {
  interactionId: string;
  direction: "inbound" | "outbound";
  /** Inbound only; never stored. */
  caller: IndianMobile | null;
  startedAt: string;
  durationS: number;
  /** `hindi`: the words as spoken; false when only a translation was given, which the check cannot read. */
  transcript: { role: "agent" | "user"; text: string; hindi: boolean }[];
  /** An outbound call's result, by Sarvam's attempt id. */
  outbound: { attemptId: string; connected: boolean } | null;
}

export interface AgentCallDeps {
  calls: AgentCallRepo;
  callers: CallerDirectory;
  vault: Pick<PhoneVault, "hash">;
  confirmations: Pick<PhoneConfirmationRepo, "failAttempt">;
  ids: IdGenerator;
  clock: Clock;
}

export function logToolCall(deps: Pick<AgentCallDeps, "calls">, entry: ToolCallLog): Promise<void> {
  return deps.calls.logTool(entry);
}

export type ReportResult = { kind: "saved" | "repeat"; numberCheck: "ok" | "mismatch" | "not_checked"; mismatches: number };

export async function recordCallReport(deps: AgentCallDeps, report: CallReport): Promise<ReportResult> {
  // A confirmation call nobody answered: the website stops waiting at once.
  if (report.outbound && !report.outbound.connected) await deps.confirmations.failAttempt(report.outbound.attemptId);

  const [caller, says] = await Promise.all([
    report.caller ? deps.callers.byPhoneHash(deps.vault.hash(report.caller)) : Promise.resolve({ kind: "unknown" as const }),
    deps.calls.saysFor(report.interactionId),
  ]);
  const agentTurns = report.transcript.filter((t) => t.role === "agent");
  const readable = agentTurns.length > 0 && agentTurns.every((t) => t.hindi);
  const mismatches = readable ? unbackedNumbers(agentTurns.map((t) => t.text), says) : [];
  const numberCheck = !readable ? "not_checked" : mismatches.length ? "mismatch" : "ok";

  const role = caller.kind === "unknown" ? "unknown" : caller.kind;
  const actorId = caller.kind === "farmer" ? caller.farmer.id : caller.kind === "buyer" ? caller.buyer.id : caller.kind === "partner" ? caller.partner.id : null;
  const inserted = await deps.calls.saveCall({
    id: deps.ids.uuid(),
    interactionId: report.interactionId,
    direction: report.direction,
    role,
    actorId,
    startedAt: report.startedAt,
    durationS: report.durationS,
    transcript: report.transcript.map(({ role: r, text }) => ({ role: r, text })),
    numberCheck,
    mismatches,
  });
  return { kind: inserted ? "saved" : "repeat", numberCheck, mismatches: mismatches.length };
}

export type CallsView = { kind: "listed"; calls: CallWithTools[]; disowned: DisownedOffer[] } | { kind: "signed_out" } | { kind: "forbidden" };

/** `/admin` calls view: newest calls with their tool replies and number check, and "not me" reports. */
export async function listAgentCalls(
  deps: { identity: StaffIdentity; calls: AgentCallRepo; offers: OfferRepo; limit: number },
  before: string | null,
): Promise<CallsView> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };
  if (!actor.isAdmin) return { kind: "forbidden" };
  const [calls, disowned] = await Promise.all([deps.calls.list(deps.limit, before), before ? Promise.resolve([]) : deps.offers.disowned(deps.limit)]);
  return { kind: "listed", calls, disowned };
}

export type DisownResult = { kind: "disowned" } | { kind: "not_found" } | { kind: "signed_out" } | { kind: "not_buyer" };

/** The buyer's "not me" on an offer set by call: withdrawn at once and listed for an admin. */
export async function disownOffer(deps: { identity: StaffIdentity; buyers: BuyerRepo; offers: OfferRepo; clock: Clock }, offerId: string): Promise<DisownResult> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };
  const buyer = await deps.buyers.byUser(actor.userId);
  if (!buyer) return { kind: "not_buyer" };
  return (await deps.offers.disown(buyer.id, offerId, deps.clock.now().toISOString())) ? { kind: "disowned" } : { kind: "not_found" };
}

/** Transcripts and tool replies are kept 30 days (docs/04 Part B); consents outlive them. */
export function purgeAgentCalls(deps: Pick<AgentCallDeps, "calls" | "clock">, keepDays: number): Promise<number> {
  return deps.calls.purge(new Date(deps.clock.now().getTime() - keepDays * 86_400_000).toISOString());
}
