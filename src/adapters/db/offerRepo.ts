import { and, desc, eq, gt, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";
import type { Offer, OfferStatus } from "@/core/domain/offer";
import { OfferClashError, type OfferRepo, type DisownedOffer, type OfferWrite, type VillageOffer } from "@/core/ports/offerRepo";
import { buyers, crops, offers } from "./schema";
import type { Db } from "./types";

type Row = typeof offers.$inferSelect;

/** A unique violation on the one-live-offer index, however the driver wraps it. */
function isLiveClash(error: unknown): boolean {
  for (let e: unknown = error; e && typeof e === "object"; e = (e as { cause?: unknown }).cause) {
    const { code, constraint, message } = e as { code?: string; constraint?: string; message?: string };
    if (code === "23505" && (constraint ?? message ?? "").includes("offers_one_live_per_buyer_crop")) return true;
  }
  return false;
}

const toOffer = (r: Row): Offer => ({
  id: r.id,
  buyerId: r.buyerId,
  cropId: r.cropId,
  pricePaisePerQtl: r.pricePaisePerQtl,
  deductions: r.deductions,
  minKg: r.minKg,
  maxKg: r.maxKg,
  pickupVillageIds: r.pickupVillageIds,
  buyerCollects: r.buyerCollects,
  validUntil: r.validUntil.toISOString(),
  status: r.status as OfferStatus,
  setVia: r.setVia === "call" ? "call" : "web",
  setCallInteractionId: r.setCallInteractionId,
  createdAt: r.createdAt.toISOString(),
});

/** Buyers' offers (docs/04 Part B, B2); one statement per method. */
export class DrizzleOfferRepo implements OfferRepo {
  constructor(private readonly db: Db) {}

  async liveForBuyer(buyerId: string, now: string): Promise<Offer[]> {
    const rows = await this.db
      .select()
      .from(offers)
      .where(and(eq(offers.buyerId, buyerId), eq(offers.status, "live"), gt(offers.validUntil, new Date(now))))
      .orderBy(desc(offers.createdAt));
    return rows.map(toOffer);
  }

  async retireLive(buyerId: string, cropId: number): Promise<void> {
    await this.db
      .update(offers)
      .set({ status: "replaced" })
      .where(and(eq(offers.buyerId, buyerId), eq(offers.cropId, cropId), eq(offers.status, "live")));
  }

  async insert(o: OfferWrite): Promise<Offer> {
    try {
      return await this.insertRow(o);
    } catch (error) {
      throw isLiveClash(error) ? new OfferClashError() : error;
    }
  }

  private async insertRow(o: OfferWrite): Promise<Offer> {
    const [row] = await this.db
      .insert(offers)
      .values({
        id: o.id,
        buyerId: o.buyerId,
        cropId: o.cropId,
        pricePaisePerQtl: o.pricePaisePerQtl,
        deductions: o.deductions,
        minKg: o.minKg,
        maxKg: o.maxKg,
        pickupVillageIds: o.pickupVillageIds,
        buyerCollects: o.buyerCollects,
        validUntil: new Date(o.validUntil),
        setVia: o.setVia,
        setCallInteractionId: o.setCallInteractionId,
        createdAt: new Date(o.createdAt),
      })
      .returning();
    return toOffer(row!);
  }

  async withdraw(buyerId: string, offerId: string): Promise<boolean> {
    const rows = await this.db
      .update(offers)
      .set({ status: "withdrawn" })
      .where(and(eq(offers.id, offerId), eq(offers.buyerId, buyerId), inArray(offers.status, ["live", "withdrawn"])))
      .returning({ id: offers.id });
    return rows.length > 0;
  }

  async liveForVillage(cropSlug: string, villageId: number, now: string): Promise<VillageOffer[]> {
    const rows = await this.db
      .select({ offer: offers, buyerName: buyers.name })
      .from(offers)
      .innerJoin(buyers, eq(buyers.id, offers.buyerId))
      .innerJoin(crops, eq(crops.id, offers.cropId))
      .where(
        and(
          eq(crops.slug, cropSlug),
          eq(offers.status, "live"),
          gt(offers.validUntil, new Date(now)),
          eq(buyers.status, "approved"),
          sql`${villageId} = any(${offers.pickupVillageIds})`,
        ),
      );
    return rows.map((r) => ({ ...toOffer(r.offer), buyerName: r.buyerName }));
  }

  async expire(now: string): Promise<number> {
    const rows = await this.db
      .update(offers)
      .set({ status: "expired" })
      .where(and(eq(offers.status, "live"), lte(offers.validUntil, new Date(now))))
      .returning({ id: offers.id });
    return rows.length;
  }

  async latestForBuyerCrop(buyerId: string, cropId: number): Promise<Offer | null> {
    const [row] = await this.db
      .select()
      .from(offers)
      .where(and(eq(offers.buyerId, buyerId), eq(offers.cropId, cropId), isNull(offers.disownedAt)))
      .orderBy(desc(offers.createdAt))
      .limit(1);
    return row ? toOffer(row) : null;
  }

  async disown(buyerId: string, offerId: string, at: string): Promise<boolean> {
    const rows = await this.db
      .update(offers)
      .set({ status: sql`case when ${offers.status} = 'live' then 'withdrawn'::offer_status else ${offers.status} end`, disownedAt: sql`coalesce(${offers.disownedAt}, ${new Date(at)})` })
      .where(and(eq(offers.id, offerId), eq(offers.buyerId, buyerId), eq(offers.setVia, "call")))
      .returning({ id: offers.id });
    return rows.length > 0;
  }

  async disowned(limit: number): Promise<DisownedOffer[]> {
    const rows = await this.db
      .select({ offer: offers, buyerName: buyers.name })
      .from(offers)
      .innerJoin(buyers, eq(buyers.id, offers.buyerId))
      .where(isNotNull(offers.disownedAt))
      .orderBy(desc(offers.disownedAt))
      .limit(limit);
    return rows.map((r) => ({ ...toOffer(r.offer), buyerName: r.buyerName, disownedAt: r.offer.disownedAt!.toISOString() }));
  }
}
