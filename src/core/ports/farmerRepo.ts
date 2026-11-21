import type { SealedPhone } from "./phoneVault";

/** A registered farmer (D48 c): found by the number, never by a login. No phone number in this shape. */
export interface Farmer {
  id: string;
  villageId: number;
  cropIds: number[];
  nameSpoken: string | null;
  createdVia: "call" | "web";
  verifiedVia: "caller_id" | "agent_call";
  createdAt: string;
}

export type FarmerWrite = Omit<Farmer, "createdAt"> & { phone: SealedPhone; createdAt: string };

/** Farmers by their number's keyed hash. Every method is one statement. */
export interface FarmerRepo {
  byPhoneHash(phoneHash: string): Promise<Farmer | null>;
  /**
   * Registers the number, or updates the farmer who already holds it (same id and created time;
   * village, crops and name replaced, a spoken name kept when the new one is empty). Safe to repeat.
   */
  upsert(farmer: FarmerWrite): Promise<Farmer>;
}
