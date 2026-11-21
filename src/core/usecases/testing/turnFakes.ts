import type { AudioClip } from "../../domain/audio";
import type { VillageOffer } from "../../ports/offerRepo";
import type { PriceQuote } from "../../ports/priceQuoteRepo";
import type { ReplySpeech } from "../../ports/replySpeech";
import type { SessionRecord } from "../../ports/sessionRepo";
import { SttError, type SpeechToText, type SttFailure, type SttHint } from "../../ports/speechToText";
import type { TurnRecord } from "../../ports/turnRepo";
import type { TapTurnDeps } from "../handleTapTurn";
import type { VoiceTurnDeps } from "../handleVoiceTurn";

/** Small fakes for use-case tests (core tests do not import adapters: layering rule). */

export const CROPS = [
  { id: 1, slug: "parwal", nameHi: "परवल", unitDisplay: "kg" as const },
  { id: 2, slug: "bhindi", nameHi: "भिंडी", unitDisplay: "kg" as const },
  { id: 3, slug: "aloo", nameHi: "आलू", unitDisplay: "kg" as const },
];

export const PRICE: PriceQuote = {
  market: { slug: "samastipur", nameHi: "समस्तीपुर", spokenNameHi: "समस्तीपुर", nameEn: "Samastipur" },
  roadKm: 12,
  priceDate: "2026-11-14",
  minPaisePerQtl: 150_000,
  maxPaisePerQtl: 250_000,
  modalPaisePerQtl: 200_000,
  source: "agmarknet",
};

export function clip(): AudioClip {
  return { bytes: new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1]), mime: "audio/webm;codecs=opus", durationMs: 2_400, sampleRateHz: null };
}

export class ScriptedStt implements SpeechToText {
  readonly vendor = "scripted";
  readonly hints: SttHint[] = [];
  failure: SttFailure | null = null;
  constructor(private readonly lines: string[] = []) {}
  say(text: string) {
    this.lines.push(text);
  }
  async transcribe(_clip: AudioClip, hint: SttHint) {
    this.hints.push(hint);
    if (this.failure) throw new SttError(this.failure, "scripted failure");
    return { text: this.lines.shift() ?? "", vendor: this.vendor };
  }
}

export function setupTurns(
  opts: { quotes?: Record<string, PriceQuote | null>; offers?: Record<string, VillageOffer[]>; speech?: ReplySpeech | null; stt?: SpeechToText | null } = {},
) {
  const sessions = new Map<string, SessionRecord>([["s1", { id: "s1", channel: "web", villageId: 1, state: {} }]]);
  const recorded: TurnRecord[] = [];
  const lookups: string[] = [];
  const spoken: string[] = [];
  let n = 0;

  const speech: ReplySpeech | null =
    opts.speech === undefined
      ? {
          speak: async (text) => {
            spoken.push(text);
            return { url: `https://audio.test/${spoken.length}.aac`, cached: false };
          },
        }
      : opts.speech;

  const base: TapTurnDeps = {
    sessions: {
      create: async () => ({ id: "x", channel: "web", villageId: null, state: {} }),
      find: async (id) => (sessions.has(id) ? structuredClone(sessions.get(id)!) : null),
    },
    // No buyer offers unless a test sets some (B2).
    offers: {
      liveForBuyer: async () => [],
      retireLive: async () => undefined,
      insert: async () => {
        throw new Error("not used in turn tests");
      },
      withdraw: async () => false,
      liveForVillage: async (slug) => structuredClone(opts.offers?.[slug] ?? []),
      latestForBuyerCrop: async () => null,
      disown: async () => false,
      disowned: async () => [],
      expire: async () => 0,
    },
    quotes: {
      latestForVillage: async (slug, _village, asOf) => {
        lookups.push(asOf);
        const crop = CROPS.find((c) => c.slug === slug);
        if (!crop) return null;
        const quote = opts.quotes && slug in opts.quotes ? opts.quotes[slug]! : PRICE;
        return { crop, quote };
      },
      latestForVillageSlug: async () => null,
      latestForEveryVillage: async () => [],
      sameDayPricesForVillageSlug: async () => null,
    },
    catalog: { list: async () => CROPS.map(({ slug, nameHi }) => ({ slug, nameHi })) },
    turns: {
      find: async (sid, cid) => recorded.find((t) => t.sessionId === sid && t.clientTurnId === cid)?.response ?? null,
      record: async (t) => {
        if (recorded.some((r) => r.sessionId === t.sessionId && r.clientTurnId === t.clientTurnId)) return false;
        recorded.push(t);
        const s = sessions.get(t.sessionId);
        if (s) s.state = t.sessionState;
        return true;
      },
    },
    speech,
    clock: { now: () => new Date("2026-11-15T06:00:00Z") },
    ids: { secureId: () => "secure", uuid: () => `turn-${++n}` },
    staleAfterDays: 3,
  };

  const stt = opts.stt === undefined ? new ScriptedStt() : opts.stt;
  const voice: VoiceTurnDeps = {
    ...base,
    stt,
    languageCode: "hi-IN",
    lexicon: {
      entries: async () => [
        ...CROPS.map((c) => ({ cropSlug: c.slug, alias: c.nameHi })),
        { cropSlug: "parwal", alias: "parwal" },
      ],
    },
  };

  return { tap: base, voice, stt, recorded, lookups, spoken, sessions };
}
