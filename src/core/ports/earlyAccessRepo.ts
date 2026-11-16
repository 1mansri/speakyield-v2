import type { EarlyAccessRequest } from "../domain/earlyAccess";

/**
 * The early-access outbox (D44): every request is saved here first; a background job emails the
 * ones not yet delivered. The hourly limits are counted elsewhere (RateLimiter), so nothing here
 * says where a request came from.
 */
export interface EarlyAccessRepo {
  /** Saves a request; saving the same `requestId` again changes nothing. One statement. */
  save(request: EarlyAccessRequest): Promise<void>;
  /** Requests not yet emailed, oldest first, skipping ones that failed `maxAttempts` times. One statement. */
  pending(limit: number, maxAttempts: number): Promise<EarlyAccessRequest[]>;
  /** Marks requests as emailed. One statement. */
  markDelivered(requestIds: string[], at: string): Promise<void>;
  /** Counts one more failed attempt for each request. One statement. */
  markFailed(requestIds: string[]): Promise<void>;
}
