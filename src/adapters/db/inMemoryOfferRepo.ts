import type { Offer } from "@/core/domain/offer";
import { OfferClashError, type OfferRepo, type DisownedOffer, type OfferWrite, type VillageOffer } from "@/core/ports/offerRepo";
import type { InMemoryBuyerRepo } from "./inMemoryStaffRepos";
import type { Snapshottable } from "./inMemoryUnitOfWork";

/** Offers in memory; passes the same contract test as DrizzleOfferRepo. */
export class InMemoryOfferRepo implements OfferRepo, Snapshottable {
  private rows: Offer[] = [];
  private disownedAt = new Map<string, string>();

  constructor(
    private readonly buyers: InMemoryBuyerRepo,
    private readonly cropIdForSlug: (slug: string) => number | null,
  ) {}

  snapshot(): () => void {
    const copy = structuredClone(this.rows);
    const disowned = new Map(this.disownedAt);
    return () => {
      this.rows = copy;
      this.disownedAt = disowned;
    };
  }

  async liveForBuyer(buyerId: string, now: string): Promise<Offer[]> {
    return this.rows
      .filter((o) => o.buyerId === buyerId && o.status === "live" && o.validUntil > now)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => structuredClone(o));
  }

  async retireLive(buyerId: string, cropId: number): Promise<void> {
    for (const o of this.rows) if (o.buyerId === buyerId && o.cropId === cropId && o.status === "live") o.status = "replaced";
  }

  async insert(w: OfferWrite): Promise<Offer> {
    if (this.rows.some((o) => o.buyerId === w.buyerId && o.cropId === w.cropId && o.status === "live")) {
      throw new OfferClashError();
    }
    const offer: Offer = { ...structuredClone(w), status: "live" };
    this.rows.push(offer);
    return structuredClone(offer);
  }

  async withdraw(buyerId: string, offerId: string): Promise<boolean> {
    const o = this.rows.find((x) => x.id === offerId && x.buyerId === buyerId && (x.status === "live" || x.status === "withdrawn"));
    if (!o) return false;
    o.status = "withdrawn";
    return true;
  }

  async liveForVillage(cropSlug: string, villageId: number, now: string): Promise<VillageOffer[]> {
    const cropId = this.cropIdForSlug(cropSlug);
    return this.rows.flatMap((o) => {
      const buyer = this.buyers.byId(o.buyerId);
      const fits = o.cropId === cropId && o.status === "live" && o.validUntil > now && o.pickupVillageIds.includes(villageId) && buyer?.status === "approved";
      return fits && buyer ? [{ ...structuredClone(o), buyerName: buyer.businessName }] : [];
    });
  }

  async expire(now: string): Promise<number> {
    let n = 0;
    for (const o of this.rows) {
      if (o.status === "live" && o.validUntil <= now) {
        o.status = "expired";
        n += 1;
      }
    }
    return n;
  }

  async latestForBuyerCrop(buyerId: string, cropId: number): Promise<Offer | null> {
    const found = this.rows
      .filter((o) => o.buyerId === buyerId && o.cropId === cropId && !this.disownedAt.has(o.id))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    return found ? structuredClone(found) : null;
  }

  async disown(buyerId: string, offerId: string, at: string): Promise<boolean> {
    const o = this.rows.find((x) => x.id === offerId && x.buyerId === buyerId && x.setVia === "call");
    if (!o) return false;
    if (o.status === "live") o.status = "withdrawn";
    if (!this.disownedAt.has(o.id)) this.disownedAt.set(o.id, at);
    return true;
  }

  async disowned(limit: number): Promise<DisownedOffer[]> {
    return this.rows
      .flatMap((o) => {
        const at = this.disownedAt.get(o.id);
        const buyer = this.buyers.byId(o.buyerId);
        return at && buyer ? [{ ...structuredClone(o), buyerName: buyer.businessName, disownedAt: at }] : [];
      })
      .sort((a, b) => b.disownedAt.localeCompare(a.disownedAt))
      .slice(0, limit);
  }
}
