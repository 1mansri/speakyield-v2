import type { Farmer } from "./farmerRepo";
import type { StaffStatus } from "../domain/staff";

/** Who a phone number belongs to (D49 d), without the number itself. */
export type Caller =
  | { kind: "farmer"; farmer: Farmer }
  | { kind: "buyer"; buyer: { id: string; userId: string; businessName: string; status: StaffStatus; available: boolean; cropIds: number[] } }
  | { kind: "partner"; partner: { id: string; name: string; status: StaffStatus } }
  | { kind: "unknown" };

export interface CallerDirectory {
  /** One statement across farmers, buyers and delivery partners. A number held by none is unknown. */
  byPhoneHash(phoneHash: string): Promise<Caller>;
}
