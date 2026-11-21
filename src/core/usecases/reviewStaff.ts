import type { BuyerProfile, PartnerProfile, StaffKind, StaffStatus } from "../domain/staff";
import type { Clock } from "../ports/clock";
import type { PhoneVault } from "../ports/phoneVault";
import type { StaffIdentity } from "../ports/staffIdentity";
import type { BuyerRepo, PartnerRepo } from "../ports/staffRepos";
import { openBuyer, openPartner } from "./staffProfiles";

/**
 * The admin's approvals (docs/07 B1): buyers and delivery partners waiting for approval, and
 * approving or blocking one. Admins only; the check is here, not only in the page (docs/06).
 */

export interface ReviewStaffDeps {
  identity: StaffIdentity;
  buyers: BuyerRepo;
  partners: PartnerRepo;
  vault: PhoneVault;
  clock: Clock;
  /** How many of each kind one list shows. */
  listLimit: number;
}

export type StaffQueue = { buyers: BuyerProfile[]; partners: PartnerProfile[] };

export type QueueResult = { kind: "listed"; queue: StaffQueue } | { kind: "signed_out" } | { kind: "forbidden" };

export type DecisionResult = { kind: "done"; status: StaffStatus } | { kind: "not_found" } | { kind: "signed_out" } | { kind: "forbidden" };

export async function listStaffByStatus(deps: ReviewStaffDeps, status: StaffStatus, kinds: readonly StaffKind[] = ["buyer", "partner"]): Promise<QueueResult> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };
  if (!actor.isAdmin) return { kind: "forbidden" };
  const [buyers, partners] = await Promise.all([
    kinds.includes("buyer") ? deps.buyers.listByStatus(status, deps.listLimit) : [],
    kinds.includes("partner") ? deps.partners.listByStatus(status, deps.listLimit) : [],
  ]);
  return {
    kind: "listed",
    queue: { buyers: buyers.map((b) => openBuyer(deps.vault, b)), partners: partners.map((p) => openPartner(deps.vault, p)) },
  };
}

export async function decideStaff(deps: ReviewStaffDeps, input: { kind: StaffKind; id: string; status: "approved" | "blocked" }): Promise<DecisionResult> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };
  if (!actor.isAdmin) return { kind: "forbidden" };
  const repo = input.kind === "buyer" ? deps.buyers : deps.partners;
  const updated = await repo.setStatus(input.id, input.status, actor.userId, deps.clock.now().toISOString());
  return updated ? { kind: "done", status: updated.status } : { kind: "not_found" };
}
