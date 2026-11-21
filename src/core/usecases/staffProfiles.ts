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
import { PhoneTakenError, type BuyerRepo, type PartnerRepo, type StoredBuyer, type StoredPartner } from "../ports/staffRepos";
import type { UnitOfWork } from "../ports/unitOfWork";

/**
 * Buyers' and delivery partners' own profiles (D48 d, h; docs/07 B1). One signed-in person has at
 * most one role: a buyer cannot also be a partner. Saving a profile and recording the agreement to
 * the notice happen in one transaction (docs/12 §4.3); saving again updates the same profile.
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
  | { kind: "blocked" }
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

/**
 * Checks shared by both roles, inside the transaction: the person has no profile in the other role,
 * and no one else holds the number in either role (a caller's number must find one person, D49 d).
 */
async function clashes(tx: StaffTx, userId: string, phoneHash: string, otherRole: "buyers" | "partners"): Promise<"other_role" | "phone_taken" | null> {
  const [other, buyerHolder, partnerHolder] = [
    await tx[otherRole].byUser(userId),
    await tx.buyers.userIdForPhone(phoneHash),
    await tx.partners.userIdForPhone(phoneHash),
  ];
  if (other) return "other_role";
  if ((buyerHolder !== null && buyerHolder !== userId) || (partnerHolder !== null && partnerHolder !== userId)) return "phone_taken";
  return null;
}

/** A unique-constraint clash that slipped past the check (two saves at once) is the same answer. */
async function orPhoneTaken<T>(work: () => Promise<T>): Promise<T | { kind: "phone_taken" }> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof PhoneTakenError) return { kind: "phone_taken" };
    throw error;
  }
}

/**
 * The buyer's own profile. An approved buyer who changes their number or business name goes back
 * to pending, because the admin approved that number and that name; a blocked buyer cannot save.
 */
export async function saveBuyerProfile(deps: StaffProfileDeps, input: BuyerProfileInput): Promise<SaveResult<BuyerProfile, BuyerField>> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };

  const checked = checkBuyerProfile(input, await loadChoices(deps.choices));
  if (!checked.ok) return { kind: "invalid", fields: checked.fields };
  const { phone, ...rest } = checked.value;
  const sealed = deps.vault.seal(phone);

  return orPhoneTaken(() =>
    deps.uow.run(async (tx): Promise<SaveResult<BuyerProfile, BuyerField>> => {
      const clash = await clashes(tx, actor.userId, sealed.hash, "partners");
      if (clash) return { kind: clash };
      const existing = await tx.buyers.byUser(actor.userId);
      if (existing?.status === "blocked") return { kind: "blocked" };
      const changedIdentity = existing !== null && (deps.vault.open(existing.phoneCiphertext) !== phone || existing.businessName !== rest.businessName);
      const saved = await tx.buyers.save({
        ...rest,
        id: existing?.id ?? deps.ids.uuid(),
        userId: actor.userId,
        phone: sealed,
        createdAt: existing?.createdAt ?? deps.clock.now().toISOString(),
        ...(changedIdentity ? { status: "pending" as const } : {}),
      });
      await tx.consents.record(webConsent("buyer", saved.id, deps.clock));
      return { kind: "saved", profile: openBuyer(deps.vault, saved) };
    }),
  );
}

/** The delivery partner's own profile; same rules as the buyer's, with the person's name. */
export async function savePartnerProfile(deps: StaffProfileDeps, input: PartnerProfileInput): Promise<SaveResult<PartnerProfile, PartnerField>> {
  const actor = await deps.identity.current();
  if (!actor) return { kind: "signed_out" };

  const checked = checkPartnerProfile(input, await loadChoices(deps.choices));
  if (!checked.ok) return { kind: "invalid", fields: checked.fields };
  const { phone, ...rest } = checked.value;
  const sealed = deps.vault.seal(phone);

  return orPhoneTaken(() =>
    deps.uow.run(async (tx): Promise<SaveResult<PartnerProfile, PartnerField>> => {
      const clash = await clashes(tx, actor.userId, sealed.hash, "buyers");
      if (clash) return { kind: clash };
      const existing = await tx.partners.byUser(actor.userId);
      if (existing?.status === "blocked") return { kind: "blocked" };
      const changedIdentity = existing !== null && (deps.vault.open(existing.phoneCiphertext) !== phone || existing.name !== rest.name);
      const saved = await tx.partners.save({
        ...rest,
        id: existing?.id ?? deps.ids.uuid(),
        userId: actor.userId,
        phone: sealed,
        createdAt: existing?.createdAt ?? deps.clock.now().toISOString(),
        ...(changedIdentity ? { status: "pending" as const } : {}),
      });
      await tx.consents.record(webConsent("partner", saved.id, deps.clock));
      return { kind: "saved", profile: openPartner(deps.vault, saved) };
    }),
  );
}
