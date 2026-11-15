import type { AudioClip } from "../domain/audio";

export interface SttHint {
  /** BCP-47, e.g. "hi-IN". */
  languageCode: string;
  /** Words the recogniser should expect (crop names); vendors that cannot use them ignore them. */
  keyterms: string[];
}

export interface Transcript {
  text: string;
  /** Which adapter produced it; stored with the turn. */
  vendor: string;
}

/** Why a transcription failed. Every kind degrades to the tap path, never an error page. */
export type SttFailure = "timeout" | "unavailable" | "rejected";

export class SttError extends Error {
  constructor(
    readonly kind: SttFailure,
    message: string,
  ) {
    super(message);
    this.name = "SttError";
  }
}

export interface SpeechToText {
  readonly vendor: string;
  /** Throws `SttError` on any failure; never waits longer than the adapter's timeout. */
  transcribe(clip: AudioClip, hint: SttHint): Promise<Transcript>;
}
