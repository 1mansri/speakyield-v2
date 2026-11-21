import {
  checkBuyerProfile,
  checkPartnerProfile,
  STAFF_NOTICE_VERSION,
  type BuyerField,
  type BuyerProfile,
  type BuyerProfileInput,
  type PartnerField,
  type PartnerProfile,
  type PartnerProfileInput,
  type ProfileChoices,
} from "../domain/staff";
import type { Clock } from "../ports/clock";
import type { ConsentRecord, ConsentRepo } from "../ports/consentRepo";
import type { IdGenerator } from "../ports/idGenerator";
import type { PhoneVault } from "../ports/phoneVault";
import type { ProfileChoicesRepo } from "../ports/profileChoicesRepo";
import type { StaffIdentity } from "../ports/staffIdentity";
import type { BuyerRepo, PartnerRepo, StoredBuyer, StoredPartner } from "../ports/staffRepos";
import type { UnitOfWork } from "../ports/unitOfWork";

/**
 * Buyers' and delivery partners' own profiles (D48 d, h; docs/07 B1). One signed-in person has at
 * most one role: a buyer cannot also be a partner. Saving a profile and recording the agreement to
 * the notice happen in one transaction (docs/12 §4.3); saving again updates the same profile and
 * keeps its approval status.
 */

export type StaffTx = { buyers: BuyerRepo; partners: PartnerRepo; consents: ConsentRepo };

export interface StaffProfileDeps {
  identity: StaffIdentity;
  choices: ProfileChoicesRepo;
  vault: PhoneVault;
  buyers: BuyerRepo;
  partners: PartnerRepo;
  uow: UnitOfWork<StaffTx>;
  ids: IdGenerator;
  clock: Clock;
}

export type SaveResult<P, F> =
  | { kind: "saved"; profile: P }
  | { kind: "invalid"; fields: F[] }
  | { kind: "phone_taken" }
  | { kind: "other_role" }
  | { kind: "signed_out" };

export type MyProfile =
  | { kind: "signed_out" }
  | { kind: "none"; isAdmin: boolean }
  | { kind: "buyer"; isAdmin: boolean; profile: BuyerProfile }
  | { kind: "partner"; isAdmin: boolean; profile: PartnerProfile };

export const openBuyer = (vault: PhoneVault, { phoneCiphertext, ...rest }: StoredBuyer): BuyerProfile => ({ ...rest, phone: vault.open(phoneCiphertext) });
export const openPartner = (vault: PhoneVault, { phoneCiphertext, ...rest }: StoredPartner): PartnerProfile => ({ ...rest, phone: vault.open(phoneCiphertext) });

async function loadChoices(repo: ProfileChoicesRepo): Promise<ProfileChoices> {
  const { crops, markets, villages } = await repo.lists();
  return {
    cropIds: new Set(crops.map((c) => c.id)),
    marketIds: new Set(markets.map((m) => m.id)),
    villageIds: new Set(villages.map((v) => v.id)),
  };
}

const webConsent = (subjectKind: ConsentRecord["subjectKind"], subjectId: string, clock: Clock): ConsentRecord => ({
  subjectKind,
  subjectId,
  noticeVersion: STAFF_NOTICE_VERSION,
  channel: "web",
  callInteractionId: null,
  givenAt: clock.now().toISOString(),
});

/** The signed-in person's profile, whichever role it is. Reads both stores at once. */
export async function myStaffProfile(deps: Pick<StaffProfileDeps, "identity" | "buyers" | "partners" | "vault">): Promise<MyProfile> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };
  const [buyer, partner] = await Promise.all([deps.buyers.byUser(actor.userId), deps.partners.byUser(actor.userId)]);
  if (buyer) return { kind: "buyer", isAdmin: actor.isAdmin, profile: openBuyer(deps.vault, buyer) };
  if (partner) return { kind: "partner", isAdmin: actor.isAdmin, profile: openPartner(deps.vault, partner) };
  return { kind: "none", isAdmin: actor.isAdmin };
}

export async function saveBuyerProfile(deps: StaffProfileDeps, input: BuyerProfileInput): Promise<SaveResult<BuyerProfile, BuyerField>> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };
  if (await deps.partners.byUser(actor.userId)) return { kind: "other_role" };

  const checked = checkBuyerProfile(input, await loadChoices(deps.choices));
  if (!checked.ok) return { kind: "invalid", fields: checked.fields };
  const { phone, ...rest } = checked.value;
  const sealed = deps.vault.seal(phone);

  return deps.uow.run(async (tx) => {
    const holder = await tx.buyers.userIdForPhone(sealed.hash);
    if (holder !== null && holder !== actor.userId) return { kind: "phone_taken" };
    const existing = await tx.buyers.byUser(actor.userId);
    const saved = await tx.buyers.save({
      ...rest,
      id: existing?.id ?? deps.ids.uuid(),
      userId: actor.userId,
      phone: sealed,
      createdAt: existing?.createdAt ?? deps.clock.now().toISOString(),
    });
    await tx.consents.record(webConsent("buyer", saved.id, deps.clock));
    return { kind: "saved", profile: openBuyer(deps.vault, saved) };
  });
}

export async function savePartnerProfile(deps: StaffProfileDeps, input: PartnerProfileInput): Promise<SaveResult<PartnerProfile, PartnerField>> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };
  if (await deps.buyers.byUser(actor.userId)) return { kind: "other_role" };

  const checked = checkPartnerProfile(input, await loadChoices(deps.choices));
  if (!checked.ok) return { kind: "invalid", fields: checked.fields };
  const { phone, ...rest } = checked.value;
  const sealed = deps.vault.seal(phone);

  return deps.uow.run(async (tx) => {
    const holder = await tx.partners.userIdForPhone(sealed.hash);
    if (holder !== null && holder !== actor.userId) return { kind: "phone_taken" };
    const existing = await tx.partners.byUser(actor.userId);
    const saved = await tx.partners.save({
      ...rest,
      id: existing?.id ?? deps.ids.uuid(),
      userId: actor.userId,
      phone: sealed,
      createdAt: existing?.createdAt ?? deps.clock.now().toISOString(),
    });
    await tx.consents.record(webConsent("partner", saved.id, deps.clock));
    return { kind: "saved", profile: openPartner(deps.vault, saved) };
  });
}
