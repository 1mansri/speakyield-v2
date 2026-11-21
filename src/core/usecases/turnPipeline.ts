import { istDate } from "../domain/dates";
import type { Effect } from "../dialogue/effects";
import { parseState, type DialogueState } from "../dialogue/state";
import { step } from "../dialogue/step";
import type { Clock } from "../ports/clock";
import type { CropCatalog } from "../ports/cropCatalog";
import type { IdGenerator } from "../ports/idGenerator";
import { bestOffer } from "../pricing/offerNet";
import type { OfferRepo } from "../ports/offerRepo";
import type { PriceQuoteRepo } from "../ports/priceQuoteRepo";
import type { ReplySpeech } from "../ports/replySpeech";
import type { SessionRecord } from "../ports/sessionRepo";
import type { TurnRecord, TurnRepo } from "../ports/turnRepo";
import { renderChooseCrop } from "../replies/chooseCropReply";
import { renderPrice } from "../replies/priceReply";
import type { Card, Screen, TraceStep, TurnResponse } from "../replies/turnResponse";
import type { Intent } from "../understanding/intent";

/**
 * Everything after "understanding", shared by voice and tap turns so they cannot drift apart
 * (docs/02): dialogue step → effect → reply template → speech → one statement that records the
 * turn, marks the session seen and saves the dialogue state.
 */

export interface PipelineDeps {
  quotes: PriceQuoteRepo;
  /** Buyers' live offers (B2), said beside the mandi price. */
  offers: OfferRepo;
  /** How long a turn waits for the offers before answering with the mandi price alone (rule 5). */
  offerLookupMs?: number;
  catalog: CropCatalog;
  turns: TurnRepo;
  /** Null when speech is switched off (no key): replies come back with `audioUrl: null`. */
  speech: ReplySpeech | null;
  clock: Clock;
  ids: IdGenerator;
  staleAfterDays: number;
}

export interface Reply {
  screen: Screen;
  card: Card;
  speech: string;
  nextActions: TurnResponse["nextActions"];
  outcome: string;
  trace: TraceStep[];
  dbMs: number;
}

/** The next step after a price: another crop. Phase 2 adds "कहाँ बेचूँ?", Phase 3 "बेचना है". */
const AFTER_PRICE: TurnResponse["nextActions"] = [{ label: "दूसरी फ़सल", action: "choose_crop" }];

type Runner<K extends Effect["kind"]> = (
  effect: Extract<Effect, { kind: K }>,
  session: SessionRecord,
  deps: PipelineDeps,
) => Promise<Reply | "unknown_crop">;

const ms = (deps: PipelineDeps, since: number) => deps.clock.now().getTime() - since;

/** The value, or null if it fails or takes longer than `limitMs`. */
function withinMs<T>(work: Promise<T>, limitMs: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), limitMs);
  });
  return Promise.race([work.catch(() => null), late]).finally(() => clearTimeout(timer));
}

const runners: { [K in Effect["kind"]]: Runner<K> } = {
  ShowPrice: async (effect, session, deps) => {
    const started = deps.clock.now().getTime();
    const today = istDate(deps.clock.now());
    // The mandi price and the buyers' offers at once: two statements, one round trip of waiting.
    const [found, villageOffers] = await Promise.all([
      deps.quotes.latestForVillage(effect.crop, session.villageId, today),
      // Offers are extra: if they cannot be read, the farmer still hears the mandi price (rule 5).
      session.villageId === null
        ? Promise.resolve([])
        : withinMs(deps.offers.liveForVillage(effect.crop, session.villageId, deps.clock.now().toISOString()), deps.offerLookupMs ?? 1_500),
    ]);
    const dbMs = ms(deps, started);
    if (!found) return "unknown_crop";
    const offer = villageOffers ? bestOffer(villageOffers) : null;
    const { speech, card } = renderPrice({ crop: found.crop, quote: found.quote, today, staleAfterDays: deps.staleAfterDays, offer });
    const q = found.quote;
    return {
      screen: "price",
      card,
      speech,
      nextActions: AFTER_PRICE,
      outcome: q ? "price" : "no_price",
      dbMs,
      trace: [
        { step: "price lookup", ms: dbMs, detail: q ? `${q.market.slug} · ₹${q.modalPaisePerQtl / 100}/qtl · ${q.priceDate} · ${q.source}` : `${found.crop.slug}: no real price` },
        { step: "offer lookup", ms: dbMs, detail: !villageOffers ? "failed or slow: mandi price only" : offer ? `${villageOffers.length} live · best ₹${offer.pricePaisePerQtl / 100}/qtl · set ${offer.createdAt}` : `${villageOffers.length} live` },
        { step: "reply template", ms: 0, detail: q ? (card.kind === "price" && card.stale ? "price (stale)" : "price") : "no price" },
      ],
    };
  },
  OfferCropChoices: async (effect, _session, deps) => {
    const started = deps.clock.now().getTime();
    const crops = await deps.catalog.list();
    const dbMs = ms(deps, started);
    const { speech, card } = renderChooseCrop(effect.reason, crops);
    return {
      screen: "choose_crop",
      card,
      speech,
      nextActions: [],
      outcome: `choose_crop:${effect.reason}`,
      dbMs,
      trace: [
        { step: "crop list", ms: dbMs, detail: `${crops.length} crops` },
        { step: "reply template", ms: 0, detail: `choose crop (${effect.reason})` },
      ],
    };
  },
};

/** Runs the dialogue for one intent. Phase 1 steps produce exactly one effect. */
export async function replyTo(
  deps: PipelineDeps,
  session: SessionRecord,
  intent: Intent,
): Promise<{ reply: Reply; state: DialogueState } | "unknown_crop"> {
  const result = step(parseState(session.state), intent);
  const effect = result.effects[0] ?? { kind: "OfferCropChoices", reason: "not_understood" };
  const runner = runners[effect.kind] as Runner<Effect["kind"]>;
  const reply = await runner(effect, session, deps);
  return reply === "unknown_crop" ? reply : { reply, state: result.state };
}

export interface FinishInput {
  session: SessionRecord;
  clientTurnId: string;
  startedAt: number;
  input: TurnRecord["input"];
  transcript: string | null;
  intent: Intent;
  understoodBy: TurnRecord["understoodBy"];
  sttVendor: string | null;
  reply: Reply;
  state: DialogueState;
  /** Steps before the reply (audio, transcript, understanding). */
  traceBefore: TraceStep[];
  timingsBefore: TurnRecord["timings"];
}

export type FinishResult = { status: "ok"; response: TurnResponse; replayed: boolean };

/** Speech for the reply (never fatal), then the one recording statement; safe to repeat. */
export async function speakAndRecord(deps: PipelineDeps, f: FinishInput): Promise<FinishResult> {
  const ttsStarted = deps.clock.now().getTime();
  let audioUrl: string | null = null;
  let speechDetail = "off (no key)";
  if (deps.speech) {
    try {
      const spoken = await deps.speech.speak(f.reply.speech);
      audioUrl = spoken.url;
      speechDetail = spoken.cached ? "cached ✓" : "synthesised";
    } catch (error) {
      speechDetail = `failed (${error instanceof Error ? error.name : "error"}): card only`;
    }
  }
  const ttsMs = ms(deps, ttsStarted);

  const response: TurnResponse = {
    turnId: deps.ids.uuid(),
    ...(f.transcript !== null ? { transcript: f.transcript } : {}),
    screen: f.reply.screen,
    card: f.reply.card,
    speech: { text: f.reply.speech, audioUrl },
    nextActions: f.reply.nextActions,
  };
  const totalMs = ms(deps, f.startedAt);

  const inserted = await deps.turns.record({
    id: response.turnId,
    sessionId: f.session.id,
    clientTurnId: f.clientTurnId,
    input: f.input,
    transcript: f.transcript,
    intent: { ...f.intent },
    understoodBy: f.understoodBy,
    timings: { ...f.timingsBefore, db: f.reply.dbMs, tts: ttsMs, total: totalMs },
    sttVendor: f.sttVendor,
    outcome: f.reply.outcome,
    response,
    trace: [...f.traceBefore, ...f.reply.trace, { step: "speech", ms: ttsMs, detail: speechDetail }, { step: "total", ms: totalMs }],
    sessionState: { ...f.state },
  });
  if (inserted) return { status: "ok", response, replayed: false };

  // The same turn arrived twice at once and the other copy was stored first: answer with it.
  const stored = await deps.turns.find(f.session.id, f.clientTurnId);
  return { status: "ok", response: stored ?? response, replayed: stored !== null };
}
