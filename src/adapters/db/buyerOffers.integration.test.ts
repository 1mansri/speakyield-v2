import { describe, expect, it } from "vitest";
import { FixedStaffIdentity } from "@/adapters/auth/fixedStaffIdentity";
import type { OfferInput } from "@/core/domain/offer";
import type { OfferRepo } from "@/core/ports/offerRepo";
import type { BuyerRepo, BuyerWrite } from "@/core/ports/staffRepos";
import { myOffers, saveOffer, setAvailability, withdrawOffer, type BuyerOfferDeps } from "@/core/usecases/buyerOffers";
import { expireOffers } from "@/core/usecases/expireOffers";
import { InMemoryOfferRepo } from "./inMemoryOfferRepo";
import { InMemoryBuyerRepo, InMemoryProfileChoicesRepo } from "./inMemoryStaffRepos";
import { InMemoryUnitOfWork } from "./inMemoryUnitOfWork";
import { DrizzleOfferRepo } from "./offerRepo";
import { DrizzleProfileChoicesRepo } from "./profileChoicesRepo";
import { DrizzleBuyerRepo } from "./staffRepos";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";
import { DrizzleUnitOfWork } from "./unitOfWork";

type Ref = Awaited<ReturnType<typeof insertTestReference>>;
type World = { deps: BuyerOfferDeps; identity: FixedStaffIdentity; buyers: BuyerRepo; offers: OfferRepo; ref: Ref };

let n = 0;
const ids = { uuid: () => `00000000-0000-4000-9000-${String(++n).padStart(12, "0")}`, secureId: () => `s${++n}` };
// 11:30 India time.
const clock = { now: () => new Date("2026-11-21T06:00:00.000Z") };

const worlds: Record<string, () => Promise<World>> = {
  drizzle: async () => {
    const { db } = await createTestDb();
    const ref = await insertTestReference(db);
    const identity = new FixedStaffIdentity();
    const buyers = new DrizzleBuyerRepo(db);
    const offers = new DrizzleOfferRepo(db);
    const deps: BuyerOfferDeps = {
      identity,
      buyers,
      offers,
      choices: new DrizzleProfileChoicesRepo(db),
      uow: new DrizzleUnitOfWork(db, (tx) => ({ offers: new DrizzleOfferRepo(tx) })),
      ids,
      clock,
    };
    return { deps, identity, buyers, offers, ref };
  },
  "in-memory": async () => {
    const ref: Ref = { cropA: 1, cropB: 2, near: 1, far: 2, haat: 3, village: 1, otherVillage: 2 };
    const identity = new FixedStaffIdentity();
    const buyers = new InMemoryBuyerRepo();
    const offers = new InMemoryOfferRepo(buyers, (s) => ({ "crop-a": 1, "crop-b": 2 })[s] ?? null);
    const choices = new InMemoryProfileChoicesRepo({
      crops: [
        { id: 1, slug: "crop-a", nameHi: "अ", nameEn: "A", unitDisplay: "kg" as const },
        { id: 2, slug: "crop-b", nameHi: "ब", nameEn: "B", unitDisplay: "quintal" as const },
      ],
      markets: [{ id: 1, nameHi: "म", nameEn: "M", district: "D" }],
      villages: [1, 2].map((id) => ({ id, slug: `v-${id}`, nameHi: "ग", district: "D" })),
    });
    const deps: BuyerOfferDeps = { identity, buyers, offers, choices, uow: new InMemoryUnitOfWork({ offers }, [offers]), ids, clock };
    return { deps, identity, buyers, offers, ref };
  },
};

const buyerWrite = (ref: Ref): BuyerWrite => ({
  id: "00000000-0000-4000-8000-000000000001",
  userId: "user_b1",
  businessName: "Ram Traders",
  town: "Town",
  phone: { ciphertext: "c1", hash: "h1" },
  cropIds: [ref.cropA],
  gstin: null,
  receivingMarketId: ref.near,
  createdAt: "2026-11-20T00:00:00.000Z",
});

const offerInput = (ref: Ref, change: Partial<OfferInput> = {}): OfferInput => ({
  cropId: ref.cropA,
  pricePaisePerQtl: 240_000,
  deductions: [{ labelHi: "कमीशन", kind: "bps", amount: 200 }],
  minKg: 100,
  maxKg: 5_000,
  pickupVillageIds: [ref.village],
  buyerCollects: false,
  validFor: "2h",
  ...change,
});

describe.each(Object.entries(worlds))("buyer offers: %s", (_name, make) => {
  it("refuses anyone but an approved buyer", async () => {
    const { deps, identity, buyers, ref } = await make();
    expect(await saveOffer(deps, offerInput(ref))).toEqual({ kind: "signed_out" });
    identity.actor = { userId: "user_b1", isAdmin: false };
    expect(await saveOffer(deps, offerInput(ref))).toEqual({ kind: "not_buyer" });
    await buyers.save(buyerWrite(ref));
    expect(await saveOffer(deps, offerInput(ref))).toEqual({ kind: "not_approved" });
    expect(await setAvailability(deps, true)).toEqual({ kind: "not_approved" });
    expect(await myOffers(deps)).toEqual({ kind: "not_approved" });
  });

  it("saves an offer with its end time worked out by the server, and a change replaces it", async () => {
    const { deps, identity, buyers, offers, ref } = await make();
    const b = await buyers.save(buyerWrite(ref));
    await buyers.setStatus(b.id, "approved", "admin", "2026-11-21T00:00:00.000Z");
    identity.actor = { userId: "user_b1", isAdmin: false };

    const first = await saveOffer(deps, offerInput(ref));
    expect(first).toMatchObject({ kind: "saved", offer: { validUntil: "2026-11-21T08:00:00.000Z", setVia: "web", status: "live" } });
    await saveOffer(deps, offerInput(ref, { pricePaisePerQtl: 250_000, validFor: "today" }));
    const listed = await myOffers(deps);
    expect(listed).toMatchObject({ kind: "listed", available: false, offers: [{ pricePaisePerQtl: 250_000, validUntil: "2026-11-21T18:30:00.000Z" }] });
    expect(await offers.liveForVillage("crop-a", ref.village, clock.now().toISOString())).toHaveLength(1);
  });

  it("names invalid fields, withdraws, sets availability, and expires run-out offers", async () => {
    const { deps, identity, buyers, offers, ref } = await make();
    const b = await buyers.save(buyerWrite(ref));
    await buyers.setStatus(b.id, "approved", "admin", "2026-11-21T00:00:00.000Z");
    identity.actor = { userId: "user_b1", isAdmin: false };

    expect(await saveOffer(deps, offerInput(ref, { pricePaisePerQtl: 0, validFor: "forever" }))).toEqual({ kind: "invalid", fields: ["pricePaisePerQtl", "validFor"] });
    const saved = await saveOffer(deps, offerInput(ref, { validFor: "30m" }));
    const id = saved.kind === "saved" ? saved.offer.id : "";
    expect(await setAvailability(deps, true)).toEqual({ kind: "set", available: true });
    expect(await myOffers(deps)).toMatchObject({ kind: "listed", available: true });
    expect(await withdrawOffer(deps, id)).toEqual({ kind: "withdrawn" });
    expect(await withdrawOffer(deps, id)).toEqual({ kind: "withdrawn" });
    expect(await withdrawOffer(deps, "00000000-0000-4000-8000-0000000000ff")).toEqual({ kind: "not_found" });
    // Only crops on the buyer's profile.
    expect(await saveOffer(deps, offerInput(ref, { cropId: ref.cropB }))).toEqual({ kind: "invalid", fields: ["cropId"] });

    await saveOffer(deps, offerInput(ref, { validFor: "30m" }));
    const later = { now: () => new Date("2026-11-21T07:00:00.000Z") };
    expect(await expireOffers({ offers, clock: later })).toEqual({ expired: 1 });
  });
});
