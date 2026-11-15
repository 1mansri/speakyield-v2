import type { AudioClip } from "../domain/audio";
import type { CropLexicon, LexiconEntry } from "../ports/cropLexicon";
import type { SessionRepo } from "../ports/sessionRepo";
import { SttError, type SpeechToText } from "../ports/speechToText";
import type { TurnResponse } from "../replies/turnResponse";
import { prepareLexicon } from "../understanding/lexicon";
import { understand } from "../understanding/understand";
import { replyTo, speakAndRecord, type PipelineDeps } from "./turnPipeline";

export interface VoiceTurnDeps extends PipelineDeps {
  sessions: SessionRepo;
  /** Null when no speech-to-text key is set: voice is off and the phone uses taps. */
  stt: SpeechToText | null;
  lexicon: CropLexicon;
  languageCode: string;
}

export type VoiceTurnInput = { sessionId: string; clientTurnId: string; clip: AudioClip };

export type VoiceTurnResult =
  | { status: "ok"; response: TurnResponse; replayed: boolean }
  | { status: "no_session" }
  /** Recognition failed or is switched off: the phone offers the crop photos (tap path). */
  | { status: "stt_unavailable"; reason: string };

/** Recognisers accept at most 50 expected words (Sarvam keyterms); Devanagari names first. */
function keyterms(entries: LexiconEntry[]): string[] {
  const devanagari = entries.map((e) => e.alias).filter((a) => /[ऀ-ॿ]/.test(a));
  return [...new Set(devanagari)].slice(0, 50);
}

/**
 * One spoken turn (docs/02 "One voice turn"): speech-to-text → rules → dialogue → reply → speech →
 * record. Safe to repeat with the same clientTurnId. Farmer audio is never stored, only the
 * transcript and timings (docs/06).
 */
export async function handleVoiceTurn(deps: VoiceTurnDeps, input: VoiceTurnInput): Promise<VoiceTurnResult> {
  const startedAt = deps.clock.now().getTime();
  const now = () => deps.clock.now().getTime();

  const previous = await deps.turns.find(input.sessionId, input.clientTurnId);
  if (previous) return { status: "ok", response: previous, replayed: true };

  const session = await deps.sessions.find(input.sessionId);
  if (!session) return { status: "no_session" };

  if (!deps.stt) return { status: "stt_unavailable", reason: "off" };

  const entries = await deps.lexicon.entries();

  const sttStarted = now();
  let transcript: string;
  try {
    transcript = (await deps.stt.transcribe(input.clip, { languageCode: deps.languageCode, keyterms: keyterms(entries) })).text;
  } catch (error) {
    return { status: "stt_unavailable", reason: error instanceof SttError ? error.kind : "error" };
  }
  const sttMs = now() - sttStarted;

  const parseStarted = now();
  const understood = understand(transcript, prepareLexicon(entries));
  const parseMs = now() - parseStarted;

  const answered = await replyTo(deps, session, understood.intent);
  // A crop from the lexicon always exists; if the catalogue changed under us, treat it as a miss.
  const final = answered === "unknown_crop" ? await replyTo(deps, session, { kind: "UNKNOWN" }) : answered;
  if (final === "unknown_crop") return { status: "stt_unavailable", reason: "catalogue" };

  const i = understood.intent;
  const crop = "crop" in i && i.crop ? ` · crop ${i.crop}` : "";
  return speakAndRecord(deps, {
    session,
    clientTurnId: input.clientTurnId,
    startedAt,
    input: "voice",
    transcript,
    intent: understood.intent,
    understoodBy: understood.understoodBy,
    sttVendor: deps.stt.vendor,
    reply: final.reply,
    state: final.state,
    traceBefore: [
      { step: "audio", ms: 0, detail: `${(input.clip.durationMs / 1000).toFixed(1)} s · ${(input.clip.bytes.length / 1024).toFixed(1)} KB · ${input.clip.mime}` },
      { step: "transcript", ms: sttMs, detail: `${deps.stt.vendor}: "${transcript}"` },
      { step: "understood", ms: parseMs, detail: `${i.kind}${crop} (${understood.understoodBy}${understood.cropMatch ? `, ${understood.cropMatch} match` : ""})` },
    ],
    timingsBefore: { stt: sttMs, parse: parseMs },
  });
}
