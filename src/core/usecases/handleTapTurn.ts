import { addDays, istDate } from "../domain/dates";
import type { Clock } from "../ports/clock";
import type { IdGenerator } from "../ports/idGenerator";
import type { PriceQuoteRepo } from "../ports/priceQuoteRepo";
import type { SessionRecord, SessionRepo } from "../ports/sessionRepo";
import type { TurnRepo } from "../ports/turnRepo";
import { renderPrice } from "../replies/priceReply";
import type { Card, TraceStep, TurnResponse } from "../replies/turnResponse";

export interface TapTurnDeps {
  sessions: SessionRepo;
  quotes: PriceQuoteRepo;
  turns: TurnRepo;
  clock: Clock;
  ids: IdGenerator;
  staleAfterDays: number;
}

/** Tap actions accepted so far. New actions are new handlers in `tapHandlers`, not a switch. */
export type TapRequest = { action: "ask_price"; payload: { crop: string } };

export type TapTurnInput = { sessionId: string; clientTurnId: string } & TapRequest;

export type TapTurnResult =
  | { status: "ok"; response: TurnResponse; replayed: boolean }
  | { status: "no_session" }
  | { status: "unknown_crop" };

type HandlerOutput =
  | { status: "ok"; card: Card; speech: string; intent: Record<string, unknown>; outcome: string; trace: TraceStep[] }
  | { status: "unknown_crop" };

type TapHandler<R extends TapRequest> = (req: R, session: SessionRecord, deps: TapTurnDeps) => Promise<HandlerOutput>;

const elapsed = (clock: Clock, startedAt: number) => clock.now().getTime() - startedAt;

const tapHandlers: { [A in TapRequest["action"]]: TapHandler<Extract<TapRequest, { action: A }>> } = {
  ask_price: async (req, session, deps) => {
    const started = deps.clock.now().getTime();
    const today = istDate(deps.clock.now());
    const found = await deps.quotes.latestForVillage(req.payload.crop, session.villageId, addDays(today, -deps.staleAfterDays));
    const dbMs = elapsed(deps.clock, started);
    if (!found) return { status: "unknown_crop" };
    const { speech, card } = renderPrice({
      crop: found.crop,
      quote: found.quote,
      today,
      staleAfterDays: deps.staleAfterDays,
    });
    return {
      status: "ok",
      card,
      speech,
      intent: { kind: "ASK_PRICE", crop: found.crop.slug },
      outcome: found.quote ? "price" : "no_price",
      trace: [
        { step: "price lookup", ms: dbMs, detail: found.quote ? `${found.quote.market.slug} ${found.quote.priceDate}` : "no real price" },
      ],
    };
  },
};

/**
 * A tapped turn. Enters after "understanding" (the tap already says what the farmer wants),
 * so voice and tap share everything from here on (docs/02). Safe to repeat: a known
 * clientTurnId returns the stored response.
 */
export async function handleTapTurn(deps: TapTurnDeps, input: TapTurnInput): Promise<TapTurnResult> {
  const started = deps.clock.now().getTime();

  const previous = await deps.turns.find(input.sessionId, input.clientTurnId);
  if (previous) return { status: "ok", response: previous, replayed: true };

  const session = await deps.sessions.find(input.sessionId);
  if (!session) return { status: "no_session" };

  const handler = tapHandlers[input.action] as TapHandler<TapRequest>;
  const out = await handler(input, session, deps);
  if (out.status !== "ok") return out;

  const response: TurnResponse = {
    turnId: deps.ids.uuid(),
    screen: "price",
    card: out.card,
    speech: { text: out.speech, audioUrl: null },
    nextActions: [],
  };
  const totalMs = elapsed(deps.clock, started);

  const inserted = await deps.turns.record({
    id: response.turnId,
    sessionId: session.id,
    clientTurnId: input.clientTurnId,
    input: "tap",
    transcript: null,
    intent: out.intent,
    understoodBy: "none",
    timings: { db: out.trace[0]?.ms ?? 0, total: totalMs },
    sttVendor: null,
    outcome: out.outcome,
    response,
    trace: [...out.trace, { step: "total", ms: totalMs }],
  });
  if (inserted) return { status: "ok", response, replayed: false };

  // The same turn arrived twice at once and the other copy was stored first: answer with it.
  const stored = await deps.turns.find(input.sessionId, input.clientTurnId);
  return stored ? { status: "ok", response: stored, replayed: true } : { status: "ok", response, replayed: false };
}
