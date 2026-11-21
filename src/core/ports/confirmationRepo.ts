/**
 * Read-back tokens (D49 b, docs/04 `pending_confirmations`): the result our code computed, kept
 * for a few minutes and saved only when the token comes back after a spoken yes. Every method is
 * one statement, except `use` when the token is not fresh (one more to say why).
 */
export interface PendingConfirmation {
  token: string;
  kind: "offer_change";
  actorKind: "buyer";
  actorId: string;
  payload: Record<string, unknown>;
  expiresAt: string;
}

export type UseResult = { status: "fresh" | "used"; payload: Record<string, unknown> } | { status: "expired" | "unknown" };

export interface ConfirmationRepo {
  create(confirmation: PendingConfirmation): Promise<void>;
  /**
   * Marks the token used, atomically, if it belongs to this actor and has not run out at `now`.
   * A token already used gives `used` with its payload, so a repeated confirmation saves once.
   */
  use(token: string, actorId: string, now: string): Promise<UseResult>;
}
