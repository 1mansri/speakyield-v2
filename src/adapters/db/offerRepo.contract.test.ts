import { describe, expect, it } from "vitest";
import { OfferClashError, type OfferRepo, type OfferWrite } from "@/core/ports/offerRepo";
import type { BuyerRepo, BuyerWrite } from "@/core/ports/staffRepos";
import { InMemoryOfferRepo } from "./inMemoryOfferRepo";
import { InMemoryBuyerRepo } from "./inMemoryStaffRepos";
import { DrizzleOfferRepo } from "./offerRepo";
import { DrizzleBuyerRepo } from "./staffRepos";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";

type Ref = Awaited<ReturnType<typeof insertTestReference>>;
type Harness = { offers: OfferRepo; buyers: BuyerRepo; ref: Ref; queries?: () => number };

const harnesses: Record<string, () => Promise<Harness>> = {
  drizzle: async () => {
    const { db, counter } = await createTestDb();
    const ref = await insertTestReference(db);
    return { offers: new DrizzleOfferRepo(db), buyers: new DrizzleBuyerRepo(db), ref, queries: () => counter.count };
  },
  "in-memory": async () => {
    const ref: Ref = { cropA: 1, cropB: 2, near: 1, far: 2, haat: 3, village: 1, otherVillage: 2 };
    const buyers = new InMemoryBuyerRepo();
    const slugs: Record<string, number> = { "crop-a": 1, "crop-b": 2 };
    return { offers: new InMemoryOfferRepo(buyers, (s) => slugs[s] ?? null), buyers, ref };
  },
};

const NOW = "2026-11-21T06:00:00.000Z";

const buyer = (ref: Ref, n: number): BuyerWrite => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  userId: `user_b${n}`,
  businessName: `Traders ${n}`,
  town: "Town",
  phone: { ciphertext: `c${n}`, hash: `h${n}` },
  cropIds: [ref.cropA],
  gstin: null,
  receivingMarketId: ref.near,
  createdAt: "2026-11-20T00:00:00.000Z",
});

const offer = (ref: Ref, buyerId: string, change: Partial<OfferWrite> = {}): OfferWrite => ({
  id: "00000000-0000-4000-8000-0000000000a1",
  buyerId,
  cropId: ref.cropA,
  pricePaisePerQtl: 240_000,
  deductions: [{ labelHi: "कमीशन", kind: "bps", amount: 200 }],
  minKg: 100,
  maxKg: 5_000,
  pickupVillageIds: [ref.village],
  buyerCollects: false,
  validUntil: "2026-11-21T10:00:00.000Z",
  setVia: "web",
  setCallInteractionId: null,
  createdAt: NOW,
  ...change,
});

async function approvedBuyer(h: Harness, n: number) {
  const b = await h.buyers.save(buyer(h.ref, n));
  await h.buyers.setStatus(b.id, "approved", "admin", NOW);
  return b;
}

describe.each(Object.entries(harnesses))("OfferRepo contract: %s", (_name, make) => {
  it("inserts a live offer and lists it for its buyer until it runs out", async () => {
    const h = await make();
    const b = await approvedBuyer(h, 1);
    const saved = await h.offers.insert(offer(h.ref, b.id));
    expect(saved).toEqual({ ...offer(h.ref, b.id), status: "live" });
    expect(await h.offers.liveForBuyer(b.id, NOW)).toEqual([saved]);
    expect(await h.offers.liveForBuyer(b.id, "2026-11-21T10:00:00.000Z")).toEqual([]);
  });

  it("keeps one live offer per buyer and crop: a change retires the old row first", async () => {
    const h = await make();
    const b = await approvedBuyer(h, 1);
    await h.offers.insert(offer(h.ref, b.id));
    await expect(h.offers.insert(offer(h.ref, b.id, { id: "00000000-0000-4000-8000-0000000000a2" }))).rejects.toBeInstanceOf(OfferClashError);
    await h.offers.retireLive(b.id, h.ref.cropA);
    await h.offers.insert(offer(h.ref, b.id, { id: "00000000-0000-4000-8000-0000000000a2", pricePaisePerQtl: 250_000 }));
    expect((await h.offers.liveForBuyer(b.id, NOW)).map((o) => o.pricePaisePerQtl)).toEqual([250_000]);
  });

  it("gives a village only live, unexpired offers from approved buyers whose pickup area holds it, with the buyer's name", async () => {
    const h = await make();
    const approved = await approvedBuyer(h, 1);
    const pending = await h.buyers.save(buyer(h.ref, 2));
    await h.offers.insert(offer(h.ref, approved.id));
    await h.offers.insert(offer(h.ref, pending.id, { id: "00000000-0000-4000-8000-0000000000a3" }));
    await h.offers.insert(offer(h.ref, approved.id, { id: "00000000-0000-4000-8000-0000000000a4", cropId: h.ref.cropB, pickupVillageIds: [h.ref.otherVillage] }));

    const forVillage = await h.offers.liveForVillage("crop-a", h.ref.village, NOW);
    expect(forVillage.map((o) => [o.id, o.buyerName])).toEqual([["00000000-0000-4000-8000-0000000000a1", "Traders 1"]]);
    expect(await h.offers.liveForVillage("crop-b", h.ref.village, NOW)).toEqual([]);
    expect(await h.offers.liveForVillage("crop-a", h.ref.village, "2026-11-21T11:00:00.000Z")).toEqual([]);
  });

  it("withdraws only the buyer's own offer, safe to repeat, and expires run-out ones", async () => {
    const h = await make();
    const b1 = await approvedBuyer(h, 1);
    const b2 = await approvedBuyer(h, 2);
    await h.offers.insert(offer(h.ref, b1.id));
    expect(await h.offers.withdraw(b2.id, "00000000-0000-4000-8000-0000000000a1")).toBe(false);
    expect(await h.offers.withdraw(b1.id, "00000000-0000-4000-8000-0000000000a1")).toBe(true);
    expect(await h.offers.withdraw(b1.id, "00000000-0000-4000-8000-0000000000a1")).toBe(true);
    expect(await h.offers.liveForBuyer(b1.id, NOW)).toEqual([]);

    await h.offers.insert(offer(h.ref, b2.id, { id: "00000000-0000-4000-8000-0000000000a5" }));
    expect(await h.offers.expire("2026-11-21T09:00:00.000Z")).toBe(0);
    expect(await h.offers.expire("2026-11-21T10:00:00.000Z")).toBe(1);
    expect(await h.offers.liveForBuyer(b2.id, NOW)).toEqual([]);
  });

  it("gives the buyer's newest offer for a crop in any status, as the base for a change by call", async () => {
    const h = await make();
    const b = await approvedBuyer(h, 1);
    expect(await h.offers.latestForBuyerCrop(b.id, h.ref.cropA)).toBeNull();
    await h.offers.insert(offer(h.ref, b.id, { createdAt: "2026-11-20T06:00:00.000Z" }));
    await h.offers.expire("2026-11-21T10:00:00.000Z");
    expect(await h.offers.latestForBuyerCrop(b.id, h.ref.cropA)).toMatchObject({ id: "00000000-0000-4000-8000-0000000000a1", status: "expired" });
    expect(await h.offers.latestForBuyerCrop(b.id, h.ref.cropB)).toBeNull();
  });

  it("lets a buyer disown an offer set by call: withdrawn, listed for an admin, not a base any more; safe to repeat", async () => {
    const h = await make();
    const b = await approvedBuyer(h, 1);
    await h.offers.insert(offer(h.ref, b.id, { createdAt: "2026-11-21T05:00:00.000Z" }));
    await h.offers.retireLive(b.id, h.ref.cropA);
    const byCall = { id: "00000000-0000-4000-8000-0000000000a2", setVia: "call" as const, setCallInteractionId: "call-1", pricePaisePerQtl: 250_000 };
    await h.offers.insert(offer(h.ref, b.id, byCall));

    expect(await h.offers.disown(b.id, "00000000-0000-4000-8000-0000000000a1", NOW)).toBe(false);
    expect(await h.offers.disown(b.id, byCall.id, NOW)).toBe(true);
    expect(await h.offers.disown(b.id, byCall.id, "2026-11-21T07:00:00.000Z")).toBe(true);
    expect(await h.offers.liveForBuyer(b.id, NOW)).toEqual([]);
    expect((await h.offers.latestForBuyerCrop(b.id, h.ref.cropA))?.id).toBe("00000000-0000-4000-8000-0000000000a1");
    const listed = await h.offers.disowned(10);
    expect(listed.map((o) => [o.id, o.buyerName, o.disownedAt, o.setCallInteractionId, o.status])).toEqual([[byCall.id, "Traders 1", NOW, "call-1", "withdrawn"]]);
  });

  it("reads a village's offers in one statement", async () => {
    const h = await make();
    if (!h.queries) return;
    const before = h.queries();
    await h.offers.liveForVillage("crop-a", h.ref.village, NOW);
    expect(h.queries() - before).toBe(1);
  });

  it("sets a buyer's availability", async () => {
    const h = await make();
    const b = await approvedBuyer(h, 1);
    expect((await h.buyers.byUser(b.userId))?.available).toBe(false);
    expect(await h.buyers.setAvailability(b.userId, true, NOW)).toBe(true);
    expect((await h.buyers.byUser(b.userId))?.available).toBe(true);
    expect(await h.buyers.setAvailability("nobody", true, NOW)).toBe(false);
  });
});
