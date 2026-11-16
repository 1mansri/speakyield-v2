import type { EarlyAccessRequest } from "../domain/earlyAccess";

/**
 * The early-access outbox (D44): every request is saved here first; a background job emails the
 * ones not yet delivered. `senderKey` is a one-way hash of the sender's network address, kept only
 * to limit how many requests one sender can make an hour.
 */
export interface EarlyAccessRepo {
  /** Saves a request; saving the same `requestId` again changes nothing. One statement. */
  save(request: EarlyAccessRequest, senderKey: string): Promise<void>;
  /** How many requests this sender made since `since` (ISO time). One statement. */
  countSince(senderKey: string, since: string): Promise<number>;
  /** Requests not yet emailed, oldest first, skipping ones that failed `maxAttempts` times. One statement. */
  pending(limit: number, maxAttempts: number): Promise<EarlyAccessRequest[]>;
  /** Marks requests as emailed. One statement. */
  markDelivered(requestIds: string[], at: string): Promise<void>;
  /** Counts one more failed attempt for each request. One statement. */
  markFailed(requestIds: string[]): Promise<void>;
}
