import { describe, expect, it } from "vitest";
import { FixedStaffIdentity } from "@/adapters/auth/fixedStaffIdentity";
import { FakePhoneVault } from "@/adapters/crypto/fakePhoneVault";
import type { BuyerProfileInput, PartnerProfileInput } from "@/core/domain/staff";
import type { ProfileChoicesRepo } from "@/core/ports/profileChoicesRepo";
import type { UnitOfWork } from "@/core/ports/unitOfWork";
import { decideStaff, listStaffByStatus } from "@/core/usecases/reviewStaff";
import { myStaffProfile, saveBuyerProfile, savePartnerProfile, type StaffProfileDeps, type StaffTx } from "@/core/usecases/staffProfiles";
import { DrizzleConsentRepo } from "./consentRepo";
import { InMemoryBuyerRepo, InMemoryConsentRepo, InMemoryPartnerRepo, InMemoryProfileChoicesRepo } from "./inMemoryStaffRepos";
import { InMemoryUnitOfWork } from "./inMemoryUnitOfWork";
import { DrizzleProfileChoicesRepo } from "./profileChoicesRepo";
import { consents as consentsTable } from "./schema";
import { DrizzleBuyerRepo, DrizzlePartnerRepo } from "./staffRepos";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";
import { DrizzleUnitOfWork } from "./unitOfWork";

type Ref = Awaited<ReturnType<typeof insertTestReference>>;
type World = { deps: StaffProfileDeps; identity: FixedStaffIdentity; ref: Ref; consentCount: () => Promise<number>; queries?: () => number };

let n = 0;
const ids = { uuid: () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`, secureId: () => `secure-${++n}` };
const clock = { now: () => new Date("2026-11-21T06:00:00Z") };

const worlds: Record<string, () => Promise<World>> = {
  drizzle: async () => {
    const { db, counter } = await createTestDb();
    const ref = await insertTestReference(db);
    const identity = new FixedStaffIdentity();
    const uow: UnitOfWork<StaffTx> = new DrizzleUnitOfWork(db, (tx) => ({
      buyers: new DrizzleBuyerRepo(tx),
      partners: new DrizzlePartnerRepo(tx),
      consents: new DrizzleConsentRepo(tx),
    }));
    const deps: StaffProfileDeps = {
      identity,
      choices: new DrizzleProfileChoicesRepo(db),
      vault: new FakePhoneVault(),
      buyers: new DrizzleBuyerRepo(db),
      partners: new DrizzlePartnerRepo(db),
      uow,
      ids,
      clock,
    };
    return { deps, identity, ref, consentCount: async () => (await db.select().from(consentsTable)).length, queries: () => counter.count };
  },
  "in-memory": async () => {
    const ref: Ref = { cropA: 1, cropB: 2, near: 1, far: 2, haat: 3, village: 1, otherVillage: 2 };
    const buyers = new InMemoryBuyerRepo();
    const partners = new InMemoryPartnerRepo();
    const consents = new InMemoryConsentRepo();
    const choices: ProfileChoicesRepo = new InMemoryProfileChoicesRepo({
      crops: [
        { id: 1, slug: "crop-a", nameHi: "अ", nameEn: "A", unitDisplay: "kg" as const },
        { id: 2, slug: "crop-b", nameHi: "ब", nameEn: "B", unitDisplay: "quintal" as const },
      ],
      markets: [1, 2, 3].map((id) => ({ id, nameHi: "म", nameEn: "M", district: "D" })),
      villages: [1, 2].map((id) => ({ id, slug: `v-${id}`, nameHi: "ग", district: "D" })),
    });
    const identity = new FixedStaffIdentity();
    const deps: StaffProfileDeps = {
      identity,
      choices,
      vault: new FakePhoneVault(),
      buyers,
      partners,
      uow: new InMemoryUnitOfWork({ buyers, partners, consents }, [buyers, partners, consents]),
      ids,
      clock,
    };
    return { deps, identity, ref, consentCount: async () => consents.records.length };
  },
};

const buyerInput = (ref: Ref, change: Partial<BuyerProfileInput> = {}): BuyerProfileInput => ({
  businessName: "Test Traders",
  town: "Test Town",
  phone: "98765 43210",
  cropIds: [ref.cropA],
  gstin: "",
  receivingMarketId: ref.near,
  agreed: true,
  ...change,
});

const partnerInput = (ref: Ref, change: Partial<PartnerProfileInput> = {}): PartnerProfileInput => ({
  name: "Test Driver",
  phone: "91234 56789",
  vehicle: "pickup",
  capacityKg: 1000,
  serviceVillageIds: [ref.village],
  agreed: true,
  ...change,
});

const reviewDeps = (deps: StaffProfileDeps) => ({ identity: deps.identity, buyers: deps.buyers, partners: deps.partners, vault: deps.vault, clock, listLimit: 50 });

describe.each(Object.entries(worlds))("staff profiles and approvals: %s", (_name, make) => {
  it("needs someone signed in", async () => {
    const { deps, ref } = await make();
    expect(await myStaffProfile(deps)).toEqual({ kind: "signed_out" });
    expect(await saveBuyerProfile(deps, buyerInput(ref))).toEqual({ kind: "signed_out" });
    expect(await listStaffByStatus(reviewDeps(deps), "pending")).toEqual({ kind: "signed_out" });
  });

  it("saves a buyer as pending with the number readable to its owner, and records the consent with it", async () => {
    const { deps, identity, ref, consentCount } = await make();
    identity.actor = { userId: "user_b1", isAdmin: false };
    expect(await myStaffProfile(deps)).toEqual({ kind: "none", isAdmin: false });

    const result = await saveBuyerProfile(deps, buyerInput(ref));
    expect(result).toMatchObject({ kind: "saved", profile: { userId: "user_b1", businessName: "Test Traders", phone: "+919876543210", status: "pending" } });
    expect(await myStaffProfile(deps)).toMatchObject({ kind: "buyer", isAdmin: false, profile: { phone: "+919876543210" } });
    expect(await consentCount()).toBe(1);

    // Saving again updates the same profile; the same notice is not recorded twice.
    expect(await saveBuyerProfile(deps, buyerInput(ref, { town: "Other Town" }))).toMatchObject({ kind: "saved", profile: { town: "Other Town" } });
    expect(await consentCount()).toBe(1);
  });

  it("names every invalid field and saves nothing", async () => {
    const { deps, identity, ref, consentCount } = await make();
    identity.actor = { userId: "user_b1", isAdmin: false };
    expect(await saveBuyerProfile(deps, buyerInput(ref, { phone: "12345", agreed: false }))).toEqual({ kind: "invalid", fields: ["phone", "agreed"] });
    expect(await myStaffProfile(deps)).toEqual({ kind: "none", isAdmin: false });
    expect(await consentCount()).toBe(0);
  });

  it("refuses a number another buyer holds", async () => {
    const { deps, identity, ref } = await make();
    identity.actor = { userId: "user_b1", isAdmin: false };
    await saveBuyerProfile(deps, buyerInput(ref));
    identity.actor = { userId: "user_b2", isAdmin: false };
    expect(await saveBuyerProfile(deps, buyerInput(ref))).toEqual({ kind: "phone_taken" });
  });

  it("keeps one role per person: a buyer cannot become a partner, nor a partner a buyer", async () => {
    const { deps, identity, ref } = await make();
    identity.actor = { userId: "user_x", isAdmin: false };
    expect(await savePartnerProfile(deps, partnerInput(ref))).toMatchObject({ kind: "saved", profile: { vehicle: "pickup", phone: "+919123456789" } });
    expect(await saveBuyerProfile(deps, buyerInput(ref))).toEqual({ kind: "other_role" });
    expect(await myStaffProfile(deps)).toMatchObject({ kind: "partner" });
  });

  it("lets only an admin list and decide, and the decision sticks", async () => {
    const { deps, identity, ref } = await make();
    identity.actor = { userId: "user_b1", isAdmin: false };
    const saved = await saveBuyerProfile(deps, buyerInput(ref));
    identity.actor = { userId: "user_p1", isAdmin: false };
    await savePartnerProfile(deps, partnerInput(ref));

    expect(await listStaffByStatus(reviewDeps(deps), "pending")).toEqual({ kind: "forbidden" });
    const id = saved.kind === "saved" ? saved.profile.id : "";
    expect(await decideStaff(reviewDeps(deps), { kind: "buyer", id, status: "approved" })).toEqual({ kind: "forbidden" });

    identity.actor = { userId: "user_admin", isAdmin: true };
    const queue = await listStaffByStatus(reviewDeps(deps), "pending");
    expect(queue).toMatchObject({ kind: "listed", queue: { buyers: [{ userId: "user_b1", phone: "+919876543210" }], partners: [{ userId: "user_p1" }] } });

    expect(await decideStaff(reviewDeps(deps), { kind: "buyer", id, status: "approved" })).toEqual({ kind: "done", status: "approved" });
    expect(await decideStaff(reviewDeps(deps), { kind: "partner", id: "00000000-0000-4000-8000-0000000000ff", status: "blocked" })).toEqual({ kind: "not_found" });
    expect(await listStaffByStatus(reviewDeps(deps), "pending")).toMatchObject({ queue: { buyers: [], partners: [{ userId: "user_p1" }] } });

    // Changing the town keeps the approval; changing the number or the name asks for it again.
    identity.actor = { userId: "user_b1", isAdmin: false };
    expect(await saveBuyerProfile(deps, buyerInput(ref, { town: "New Town" }))).toMatchObject({ kind: "saved", profile: { status: "approved" } });
    expect(await saveBuyerProfile(deps, buyerInput(ref, { town: "New Town", phone: "98765 00000" }))).toMatchObject({ kind: "saved", profile: { status: "pending" } });
    identity.actor = { userId: "user_admin", isAdmin: true };
    await decideStaff(reviewDeps(deps), { kind: "buyer", id, status: "approved" });
    identity.actor = { userId: "user_b1", isAdmin: false };
    expect(await saveBuyerProfile(deps, buyerInput(ref, { town: "New Town", phone: "98765 00000", businessName: "Other Name" }))).toMatchObject({ kind: "saved", profile: { status: "pending" } });
  });

  it("does not let a blocked person change their profile", async () => {
    const { deps, identity, ref } = await make();
    identity.actor = { userId: "user_p1", isAdmin: false };
    const saved = await savePartnerProfile(deps, partnerInput(ref));
    identity.actor = { userId: "user_admin", isAdmin: true };
    await decideStaff(reviewDeps(deps), { kind: "partner", id: saved.kind === "saved" ? saved.profile.id : "", status: "blocked" });
    identity.actor = { userId: "user_p1", isAdmin: false };
    expect(await savePartnerProfile(deps, partnerInput(ref, { capacityKg: 2000 }))).toEqual({ kind: "blocked" });
    expect(await myStaffProfile(deps)).toMatchObject({ kind: "partner", profile: { status: "blocked", capacityKg: 1000 } });
  });

  it("treats a number held in the other role as taken, so one number finds one person", async () => {
    const { deps, identity, ref } = await make();
    identity.actor = { userId: "user_b1", isAdmin: false };
    await saveBuyerProfile(deps, buyerInput(ref));
    identity.actor = { userId: "user_p1", isAdmin: false };
    expect(await savePartnerProfile(deps, partnerInput(ref, { phone: "98765 43210" }))).toEqual({ kind: "phone_taken" });
  });

  it("saves a profile in a bounded number of statements", async () => {
    const { deps, identity, ref, queries } = await make();
    if (!queries) return;
    identity.actor = { userId: "user_b1", isAdmin: false };
    const before = queries();
    await saveBuyerProfile(deps, buyerInput(ref));
    // choices, then in the transaction: begin, other role, two phone holders, existing, save, consent, commit.
    expect(queries() - before).toBeLessThanOrEqual(9);
  });
});
