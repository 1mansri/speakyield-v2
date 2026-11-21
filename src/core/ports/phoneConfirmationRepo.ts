import type { SealedPhone } from "./phoneVault";

/** What a website farmer filled in, kept until the agent's call confirms the number (D48 c). */
export interface WebRegistration {
  villageId: number;
  cropIds: number[];
  noticeVersion: string;
}

export type PhoneConfirmationStatus = "calling" | "confirmed" | "failed" | "expired";

export interface PhoneConfirmation {
  id: string;
  phoneHash: string;
  phoneCiphertext: string;
  registration: WebRegistration;
  attemptId: string | null;
  /** "expired" is not stored: a `calling` row past `expiresAt` reads as expired. */
  status: PhoneConfirmationStatus;
  farmerId: string | null;
  expiresAt: string;
  createdAt: string;
}

/** Every method is one statement. */
export interface PhoneConfirmationRepo {
  create(row: { id: string; phone: SealedPhone; registration: WebRegistration; expiresAt: string; createdAt: string }): Promise<void>;
  /** Read at `now`, so a `calling` row past its time reads as `expired`. */
  byId(id: string, now: string): Promise<PhoneConfirmation | null>;
  /** How many confirmations this number was sent since `since` (a cap on calls to one number). */
  countSince(phoneHash: string, since: string): Promise<number>;
  setAttempt(id: string, attemptId: string): Promise<void>;
  /** `calling` → `failed`; nothing for any other status. */
  fail(id: string): Promise<void>;
  /** `calling` → `failed` by Sarvam's attempt id (an unanswered or busy call); nothing if unknown. */
  failAttempt(attemptId: string): Promise<void>;
  /** `calling` and not run out at `now` → `confirmed` with the farmer; false otherwise. In the same transaction as the farmer. */
  confirm(id: string, farmerId: string, now: string): Promise<boolean>;
}
