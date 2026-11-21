import { asc, eq } from "drizzle-orm";
import type { StaffStatus, Vehicle } from "@/core/domain/staff";
import { PhoneTakenError, type BuyerRepo, type BuyerWrite, type PartnerRepo, type PartnerWrite, type StoredBuyer, type StoredPartner } from "@/core/ports/staffRepos";
import { buyers, deliveryPartners } from "./schema";
import type { Db } from "./types";

/**
 * Buyers and delivery partners (docs/04 Part B, B1). Every method is one statement.
 * `approved_by` / `approved_at` record who last decided a profile's status, approve or block.
 */

/** Postgres unique violation on a phone_hash constraint, however the driver wraps it. */
function isPhoneClash(error: unknown): boolean {
  for (let e: unknown = error; e && typeof e === "object"; e = (e as { cause?: unknown }).cause) {
    const { code, constraint, message } = e as { code?: string; constraint?: string; message?: string };
    if (code === "23505" && (constraint ?? message ?? "").includes("phoneHash")) return true;
  }
  return false;
}

async function phoneSafe<T>(work: Promise<T>): Promise<T> {
  try {
    return await work;
  } catch (error) {
    throw isPhoneClash(error) ? new PhoneTakenError() : error;
  }
}

type BuyerRow = typeof buyers.$inferSelect;
type PartnerRow = typeof deliveryPartners.$inferSelect;

const toBuyer = (r: BuyerRow): StoredBuyer => ({
  id: r.id,
  userId: r.clerkUserId,
  businessName: r.name,
  town: r.town,
  phoneCiphertext: r.phone,
  cropIds: r.crops,
  gstin: r.gstin,
  receivingMarketId: r.receivingMarketId,
  available: r.available,
  status: r.status as StaffStatus,
  createdAt: r.createdAt.toISOString(),
});

const toPartner = (r: PartnerRow): StoredPartner => ({
  id: r.id,
  userId: r.clerkUserId,
  name: r.name,
  phoneCiphertext: r.phone,
  vehicle: r.vehicle as Vehicle,
  capacityKg: r.capacityKg,
  serviceVillageIds: r.serviceVillageIds,
  status: r.status as StaffStatus,
  createdAt: r.createdAt.toISOString(),
});

export class DrizzleBuyerRepo implements BuyerRepo {
  constructor(private readonly db: Db) {}

  async setAvailability(userId: string, available: boolean, at: string): Promise<boolean> {
    const rows = await this.db
      .update(buyers)
      .set({ available, availableChangedAt: new Date(at) })
      .where(eq(buyers.clerkUserId, userId))
      .returning({ id: buyers.id });
    return rows.length > 0;
  }

  async byUser(userId: string): Promise<StoredBuyer | null> {
    const [row] = await this.db.select().from(buyers).where(eq(buyers.clerkUserId, userId)).limit(1);
    return row ? toBuyer(row) : null;
  }

  async userIdForPhone(phoneHash: string): Promise<string | null> {
    const [row] = await this.db.select({ userId: buyers.clerkUserId }).from(buyers).where(eq(buyers.phoneHash, phoneHash)).limit(1);
    return row?.userId ?? null;
  }

  async save(w: BuyerWrite): Promise<StoredBuyer> {
    const fields = {
      name: w.businessName,
      town: w.town,
      phone: w.phone.ciphertext,
      phoneHash: w.phone.hash,
      crops: w.cropIds,
      gstin: w.gstin,
      receivingMarketId: w.receivingMarketId,
      ...(w.status ? { status: w.status } : {}),
    };
    const [row] = await phoneSafe(
      this.db
      .insert(buyers)
      .values({ id: w.id, clerkUserId: w.userId, createdAt: new Date(w.createdAt), ...fields })
      .onConflictDoUpdate({ target: buyers.clerkUserId, set: fields })
      .returning(),
    );
    return toBuyer(row!);
  }

  async listByStatus(status: StaffStatus, limit: number): Promise<StoredBuyer[]> {
    const rows = await this.db.select().from(buyers).where(eq(buyers.status, status)).orderBy(asc(buyers.createdAt)).limit(limit);
    return rows.map(toBuyer);
  }

  async setStatus(id: string, status: StaffStatus, by: string, at: string): Promise<StoredBuyer | null> {
    const [row] = await this.db.update(buyers).set({ status, approvedBy: by, approvedAt: new Date(at) }).where(eq(buyers.id, id)).returning();
    return row ? toBuyer(row) : null;
  }
}

export class DrizzlePartnerRepo implements PartnerRepo {
  constructor(private readonly db: Db) {}

  async byUser(userId: string): Promise<StoredPartner | null> {
    const [row] = await this.db.select().from(deliveryPartners).where(eq(deliveryPartners.clerkUserId, userId)).limit(1);
    return row ? toPartner(row) : null;
  }

  async userIdForPhone(phoneHash: string): Promise<string | null> {
    const [row] = await this.db
      .select({ userId: deliveryPartners.clerkUserId })
      .from(deliveryPartners)
      .where(eq(deliveryPartners.phoneHash, phoneHash))
      .limit(1);
    return row?.userId ?? null;
  }

  async save(w: PartnerWrite): Promise<StoredPartner> {
    const fields = {
      name: w.name,
      phone: w.phone.ciphertext,
      phoneHash: w.phone.hash,
      vehicle: w.vehicle,
      capacityKg: w.capacityKg,
      serviceVillageIds: w.serviceVillageIds,
      ...(w.status ? { status: w.status } : {}),
    };
    const [row] = await phoneSafe(
      this.db
      .insert(deliveryPartners)
      .values({ id: w.id, clerkUserId: w.userId, createdAt: new Date(w.createdAt), ...fields })
      .onConflictDoUpdate({ target: deliveryPartners.clerkUserId, set: fields })
      .returning(),
    );
    return toPartner(row!);
  }

  async listByStatus(status: StaffStatus, limit: number): Promise<StoredPartner[]> {
    const rows = await this.db
      .select()
      .from(deliveryPartners)
      .where(eq(deliveryPartners.status, status))
      .orderBy(asc(deliveryPartners.createdAt))
      .limit(limit);
    return rows.map(toPartner);
  }

  async setStatus(id: string, status: StaffStatus, by: string, at: string): Promise<StoredPartner | null> {
    const [row] = await this.db
      .update(deliveryPartners)
      .set({ status, approvedBy: by, approvedAt: new Date(at) })
      .where(eq(deliveryPartners.id, id))
      .returning();
    return row ? toPartner(row) : null;
  }
}
