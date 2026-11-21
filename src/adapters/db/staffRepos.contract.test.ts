import { describe, expect, it } from "vitest";
import type { ConsentRepo } from "@/core/ports/consentRepo";
import type { ProfileChoicesRepo } from "@/core/ports/profileChoicesRepo";
import { PhoneTakenError, type BuyerRepo, type BuyerWrite, type PartnerRepo, type PartnerWrite } from "@/core/ports/staffRepos";
import { DrizzleConsentRepo } from "./consentRepo";
import { InMemoryBuyerRepo, InMemoryConsentRepo, InMemoryPartnerRepo, InMemoryProfileChoicesRepo } from "./inMemoryStaffRepos";
import { DrizzleProfileChoicesRepo } from "./profileChoicesRepo";
import { consents } from "./schema";
import { DrizzleBuyerRepo, DrizzlePartnerRepo } from "./staffRepos";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";

type Ref = Awaited<ReturnType<typeof insertTestReference>>;
type Harness = {
  buyers: BuyerRepo;
  partners: PartnerRepo;
  consents: ConsentRepo;
  choices: ProfileChoicesRepo;
  ref: Ref;
  consentCount: () => Promise<number>;
  queries?: () => number;
};

const memoryRef: Ref = { cropA: 1, cropB: 2, near: 1, far: 2, haat: 3, village: 1, otherVillage: 2 };

const harnesses: Record<string, () => Promise<Harness>> = {
  drizzle: async () => {
    const { db, counter } = await createTestDb();
    const ref = await insertTestReference(db);
    return {
      buyers: new DrizzleBuyerRepo(db),
      partners: new DrizzlePartnerRepo(db),
      consents: new DrizzleConsentRepo(db),
      choices: new DrizzleProfileChoicesRepo(db),
      ref,
      consentCount: async () => (await db.select().from(consents)).length,
      queries: () => counter.count,
    };
  },
  "in-memory": async () => {
    const consentRepo = new InMemoryConsentRepo();
    return {
      buyers: new InMemoryBuyerRepo(),
      partners: new InMemoryPartnerRepo(),
      consents: consentRepo,
      choices: new InMemoryProfileChoicesRepo({
        crops: [
          { id: 1, slug: "crop-a", nameHi: "फ़सल अ", nameEn: "Crop A", unitDisplay: "kg" },
          { id: 2, slug: "crop-b", nameHi: "फ़सल ब", nameEn: "Crop B", unitDisplay: "quintal" },
        ],
        markets: [
          { id: 1, nameHi: "पास", nameEn: "Near", district: "D1" },
          { id: 2, nameHi: "दूर (ज़िला)", nameEn: "Far", district: "D2" },
          { id: 3, nameHi: "हाट", nameEn: "Haat", district: "D1" },
        ],
        villages: [
          { id: 1, slug: "village-a", nameHi: "गाँव अ", district: "D1" },
          { id: 2, slug: "village-b", nameHi: "गाँव ब", district: "D1" },
        ],
      }),
      ref: memoryRef,
      consentCount: async () => consentRepo.records.length,
    };
  },
};

const buyer = (ref: Ref, overrides: Partial<BuyerWrite> = {}): BuyerWrite => ({
  id: "00000000-0000-4000-8000-000000000001",
  userId: "user_buyer_1",
  businessName: "Test Traders",
  town: "Test Town",
  phone: { ciphertext: "sealed-1", hash: "hash-1" },
  cropIds: [ref.cropA],
  gstin: null,
  receivingMarketId: ref.near,
  createdAt: "2026-11-21T06:00:00.000Z",
  ...overrides,
});

const partner = (ref: Ref, overrides: Partial<PartnerWrite> = {}): PartnerWrite => ({
  id: "00000000-0000-4000-8000-000000000011",
  userId: "user_partner_1",
  name: "Test Driver",
  phone: { ciphertext: "sealed-p1", hash: "hash-p1" },
  vehicle: "pickup",
  capacityKg: 1000,
  serviceVillageIds: [ref.village],
  createdAt: "2026-11-21T06:00:00.000Z",
  ...overrides,
});

describe.each(Object.entries(harnesses))("staff stores contract: %s", (_name, make) => {
  it("saves a new buyer as pending and reads it back by user and by phone", async () => {
    const { buyers, ref } = await make();
    const saved = await buyers.save(buyer(ref));
    expect(saved).toEqual({
      id: "00000000-0000-4000-8000-000000000001",
      userId: "user_buyer_1",
      businessName: "Test Traders",
      town: "Test Town",
      phoneCiphertext: "sealed-1",
      cropIds: [ref.cropA],
      gstin: null,
      receivingMarketId: ref.near,
      available: false,
      status: "pending",
      createdAt: "2026-11-21T06:00:00.000Z",
    });
    expect(await buyers.byUser("user_buyer_1")).toEqual(saved);
    expect(await buyers.userIdForPhone("hash-1")).toBe("user_buyer_1");
    expect(await buyers.userIdForPhone("hash-unknown")).toBeNull();
  });

  it("updates the same buyer on a second save, keeping its id, created time and approval", async () => {
    const { buyers, ref } = await make();
    const first = await buyers.save(buyer(ref));
    await buyers.setStatus(first.id, "approved", "user_admin", "2026-11-21T07:00:00.000Z");
    const again = await buyers.save(
      buyer(ref, { id: "00000000-0000-4000-8000-000000000099", businessName: "Renamed Traders", createdAt: "2026-11-22T00:00:00.000Z", phone: { ciphertext: "sealed-2", hash: "hash-2" } }),
    );
    expect(again).toMatchObject({ id: first.id, businessName: "Renamed Traders", status: "approved", createdAt: first.createdAt, phoneCiphertext: "sealed-2" });
    expect(await buyers.userIdForPhone("hash-1")).toBeNull();
    expect(await buyers.userIdForPhone("hash-2")).toBe("user_buyer_1");
  });

  it("refuses a second buyer with a number another buyer holds", async () => {
    const { buyers, ref } = await make();
    await buyers.save(buyer(ref));
    await expect(buyers.save(buyer(ref, { id: "00000000-0000-4000-8000-000000000002", userId: "user_buyer_2" }))).rejects.toBeInstanceOf(PhoneTakenError);
  });

  it("sets a profile back to pending when a save asks for it, and otherwise keeps the status", async () => {
    const { buyers, ref } = await make();
    const first = await buyers.save(buyer(ref));
    await buyers.setStatus(first.id, "approved", "user_admin", "2026-11-21T07:00:00.000Z");
    expect((await buyers.save(buyer(ref, { town: "Elsewhere" }))).status).toBe("approved");
    expect((await buyers.save(buyer(ref, { status: "pending" }))).status).toBe("pending");
  });

  it("lists by status oldest first, and approving or blocking changes the status", async () => {
    const { buyers, ref } = await make();
    const a = await buyers.save(buyer(ref, { id: "00000000-0000-4000-8000-00000000000a", userId: "u-a", phone: { ciphertext: "c-a", hash: "h-a" }, createdAt: "2026-11-21T06:02:00.000Z" }));
    const b = await buyers.save(buyer(ref, { id: "00000000-0000-4000-8000-00000000000b", userId: "u-b", phone: { ciphertext: "c-b", hash: "h-b" }, createdAt: "2026-11-21T06:01:00.000Z" }));
    expect((await buyers.listByStatus("pending", 10)).map((x) => x.userId)).toEqual(["u-b", "u-a"]);
    expect((await buyers.setStatus(a.id, "approved", "user_admin", "2026-11-21T07:00:00.000Z"))?.status).toBe("approved");
    expect((await buyers.setStatus(b.id, "blocked", "user_admin", "2026-11-21T07:00:00.000Z"))?.status).toBe("blocked");
    expect(await buyers.listByStatus("pending", 10)).toEqual([]);
    expect((await buyers.listByStatus("approved", 10)).map((x) => x.userId)).toEqual(["u-a"]);
    expect(await buyers.setStatus("00000000-0000-4000-8000-0000000000ff", "approved", "user_admin", "2026-11-21T07:00:00.000Z")).toBeNull();
  });

  it("does the same for delivery partners", async () => {
    const { partners, ref } = await make();
    const saved = await partners.save(partner(ref));
    expect(saved).toEqual({
      id: "00000000-0000-4000-8000-000000000011",
      userId: "user_partner_1",
      name: "Test Driver",
      phoneCiphertext: "sealed-p1",
      vehicle: "pickup",
      capacityKg: 1000,
      serviceVillageIds: [ref.village],
      status: "pending",
      createdAt: "2026-11-21T06:00:00.000Z",
    });
    expect(await partners.userIdForPhone("hash-p1")).toBe("user_partner_1");
    const again = await partners.save(partner(ref, { capacityKg: 2000, serviceVillageIds: [ref.village, ref.otherVillage] }));
    expect(again).toMatchObject({ id: saved.id, capacityKg: 2000, serviceVillageIds: [ref.village, ref.otherVillage] });
    await expect(partners.save(partner(ref, { id: "00000000-0000-4000-8000-000000000012", userId: "user_partner_2" }))).rejects.toBeInstanceOf(PhoneTakenError);
    expect((await partners.setStatus(saved.id, "approved", "user_admin", "2026-11-21T07:00:00.000Z"))?.status).toBe("approved");
  });

  it("records a consent once per subject and notice version", async () => {
    const { consents: repo, consentCount } = await make();
    const c = {
      subjectKind: "buyer" as const,
      subjectId: "00000000-0000-4000-8000-000000000001",
      noticeVersion: "staff-2026-11-21",
      channel: "web" as const,
      callInteractionId: null,
      givenAt: "2026-11-21T06:00:00.000Z",
    };
    await repo.record(c);
    await repo.record({ ...c, givenAt: "2026-11-22T06:00:00.000Z" });
    expect(await consentCount()).toBe(1);
    await repo.record({ ...c, noticeVersion: "staff-2027-01-01" });
    expect(await consentCount()).toBe(2);
  });

  it("lists crops, markets and villages in one statement", async () => {
    const { choices, ref, queries } = await make();
    const before = queries?.() ?? 0;
    const lists = await choices.lists();
    if (queries) expect(queries() - before).toBe(1);
    expect(lists.crops.map((c) => c.id)).toEqual([ref.cropA, ref.cropB]);
    expect(lists.crops[0]).toEqual({ id: ref.cropA, slug: "crop-a", nameHi: "फ़सल अ", nameEn: "Crop A", unitDisplay: "kg" });
    expect(lists.markets.map((m) => m.id)).toEqual([ref.near, ref.far, ref.haat]);
    expect(lists.markets[1]).toEqual({ id: ref.far, nameHi: "दूर (ज़िला)", nameEn: "Far", district: "D2" });
    expect(lists.villages).toEqual([
      { id: ref.village, slug: "village-a", nameHi: "गाँव अ", district: "D1" },
      { id: ref.otherVillage, slug: "village-b", nameHi: "गाँव ब", district: "D1" },
    ]);
  });
});
