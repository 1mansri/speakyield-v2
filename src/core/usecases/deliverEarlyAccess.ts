import type { Clock } from "../ports/clock";
import type { EarlyAccessInbox } from "../ports/earlyAccessInbox";
import type { EarlyAccessRepo } from "../ports/earlyAccessRepo";

export interface DeliverEarlyAccessDeps {
  repo: EarlyAccessRepo;
  /** null when this deployment cannot send email: requests wait in the outbox. */
  inbox: EarlyAccessInbox | null;
  clock: Clock;
  batch: number;
  maxAttempts: number;
}

export type DeliverySummary = { sent: number; failed: number; skipped: boolean };

/**
 * The background half of the early-access form (D44): emails every saved request that has not
 * been sent, oldest first, and records which went out. Safe to repeat: the inbox sends one email
 * per request id, and a request is marked only after its email was accepted. Two statements to
 * mark the batch, whatever its size.
 */
export async function deliverEarlyAccess(deps: DeliverEarlyAccessDeps): Promise<DeliverySummary> {
  if (!deps.inbox) return { sent: 0, failed: 0, skipped: true };
  const pending = await deps.repo.pending(deps.batch, deps.maxAttempts);
  const sent: string[] = [];
  const failed: string[] = [];
  for (const request of pending) {
    try {
      await deps.inbox.deliver(request);
      sent.push(request.requestId);
    } catch {
      failed.push(request.requestId);
    }
  }
  await deps.repo.markDelivered(sent, deps.clock.now().toISOString());
  await deps.repo.markFailed(failed);
  return { sent: sent.length, failed: failed.length, skipped: false };
}
