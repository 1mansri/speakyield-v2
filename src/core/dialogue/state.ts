/**
 * Dialogue state, kept in `sessions.state` between turns (docs/05 §4). Phase 1 needs two states:
 * IDLE and NEED_CROP (a price was asked for without a crop). Later phases add NEED_QUANTITY,
 * CONFIRM_LISTING, NEED_PHONE and POSTED. `misses` counts not-understood turns in a row, so the
 * second miss gets a different message.
 */
export type DialogueState =
  | { kind: "IDLE"; lastCrop?: string; misses: number }
  | { kind: "NEED_CROP"; for: "ASK_PRICE"; lastCrop?: string; misses: number };

export const INITIAL_STATE: DialogueState = { kind: "IDLE", misses: 0 };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Reads a stored state; anything unrecognised (an older or newer shape) starts again from IDLE. */
export function parseState(stored: unknown): DialogueState {
  if (!isRecord(stored)) return INITIAL_STATE;
  const lastCrop = typeof stored.lastCrop === "string" ? stored.lastCrop : undefined;
  const misses = typeof stored.misses === "number" && Number.isInteger(stored.misses) && stored.misses >= 0 ? Math.min(stored.misses, 10) : 0;
  const base = lastCrop ? { lastCrop, misses } : { misses };
  if (stored.kind === "IDLE") return { kind: "IDLE", ...base };
  if (stored.kind === "NEED_CROP" && stored.for === "ASK_PRICE") return { kind: "NEED_CROP", for: "ASK_PRICE", ...base };
  return INITIAL_STATE;
}
