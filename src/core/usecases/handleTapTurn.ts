import type { SessionRepo } from "../ports/sessionRepo";
import type { TurnResponse } from "../replies/turnResponse";
import type { Intent } from "../understanding/intent";
import { replyTo, speakAndRecord, type PipelineDeps } from "./turnPipeline";

export interface TapTurnDeps extends PipelineDeps {
  sessions: SessionRepo;
}

/** Tap actions accepted so far. A new action is a new entry in `tapIntents`, not a switch. */
export type TapRequest = { action: "ask_price"; payload: { crop: string } };

export type TapTurnInput = { sessionId: string; clientTurnId: string } & TapRequest;

export type TapTurnResult =
  | { status: "ok"; response: TurnResponse; replayed: boolean }
  | { status: "no_session" }
  | { status: "unknown_crop" };

/** A tap already says what the farmer wants: it enters after "understanding" (docs/02). */
const tapIntents: { [A in TapRequest["action"]]: (req: Extract<TapRequest, { action: A }>) => Intent } = {
  ask_price: (req) => ({ kind: "ASK_PRICE", crop: req.payload.crop }),
};

/**
 * A tapped turn, through the same dialogue, replies and speech as a spoken one. Safe to repeat:
 * a known clientTurnId returns the stored response.
 */
export async function handleTapTurn(deps: TapTurnDeps, input: TapTurnInput): Promise<TapTurnResult> {
  const startedAt = deps.clock.now().getTime();

  const previous = await deps.turns.find(input.sessionId, input.clientTurnId);
  if (previous) return { status: "ok", response: previous, replayed: true };

  const session = await deps.sessions.find(input.sessionId);
  if (!session) return { status: "no_session" };

  const intent = tapIntents[input.action](input);
  const answered = await replyTo(deps, session, intent);
  if (answered === "unknown_crop") return { status: "unknown_crop" };

  return speakAndRecord(deps, {
    session,
    clientTurnId: input.clientTurnId,
    startedAt,
    input: "tap",
    transcript: null,
    intent,
    understoodBy: "none",
    sttVendor: null,
    reply: answered.reply,
    state: answered.state,
    traceBefore: [{ step: "tap", ms: 0, detail: `${input.action} ${input.payload.crop}` }],
    timingsBefore: {},
  });
}
