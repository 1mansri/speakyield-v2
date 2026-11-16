import type { EarlyAccessRequest } from "../domain/earlyAccess";

/**
 * Where an early-access request from the landing page goes (D44): today an email to the team's
 * support address. Delivering the same `requestId` twice must not send two messages.
 */
export interface EarlyAccessInbox {
  deliver(request: EarlyAccessRequest): Promise<void>;
}
