import type { BuyerProfile, PartnerProfile, StaffStatus } from "../domain/staff";
import type { SealedPhone } from "./phoneVault";

/** A profile as stored: the phone number only as ciphertext (docs/06). */
export type StoredBuyer = Omit<BuyerProfile, "phone"> & { phoneCiphertext: string };
export type StoredPartner = Omit<PartnerProfile, "phone"> & { phoneCiphertext: string };

/** `status` on a write is applied to an existing profile too; left out, an existing profile keeps its status. */
export type BuyerWrite = Omit<BuyerProfile, "phone" | "status" | "available"> & { phone: SealedPhone; status?: "pending" };
export type PartnerWrite = Omit<PartnerProfile, "phone" | "status"> & { phone: SealedPhone; status?: "pending" };

/** The shared shape of the buyer and partner stores; every method is one statement. */
export interface StaffRepo<Stored, Write> {
  byUser(userId: string): Promise<Stored | null>;
  /** Who already holds this number in this store, if anyone. */
  userIdForPhone(phoneHash: string): Promise<string | null>;
  /**
   * Inserts the profile, or updates the signed-in person's existing one (same id, same status,
   * same created time; same status unless the write sets one). The unique number is backed by a
   * constraint: a clash throws PhoneTakenError.
   */
  save(profile: Write): Promise<Stored>;
  /** Oldest first, at most `limit`. */
  listByStatus(status: StaffStatus, limit: number): Promise<Stored[]>;
  /** Sets the status and who set it; null when there is no such profile. */
  setStatus(id: string, status: StaffStatus, by: string, at: string): Promise<Stored | null>;
}

export interface BuyerRepo extends StaffRepo<StoredBuyer, BuyerWrite> {
  /** Sets whether the buyer takes calls about sales; false when the buyer has no profile. One statement. */
  setAvailability(userId: string, available: boolean, at: string): Promise<boolean>;
}
export type PartnerRepo = StaffRepo<StoredPartner, PartnerWrite>;

/**
 * Thrown by `save` when the number's unique constraint refuses it: another person saved the same
 * number at the same moment, after the use case had checked it was free.
 */
export class PhoneTakenError extends Error {
  constructor() {
    super("phone number already held by another profile");
    this.name = "PhoneTakenError";
  }
}
