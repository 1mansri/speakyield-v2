import type { AudioAsset } from "../domain/audio";

export class TtsError extends Error {
  constructor(
    readonly kind: "timeout" | "unavailable" | "rejected",
    message: string,
  ) {
    super(message);
    this.name = "TtsError";
  }
}

export interface TextToSpeech {
  /**
   * Everything that changes how the text sounds (vendor, model, speaker, pace, format). Part of the
   * cache key, so changing the voice never serves audio made with the old one.
   */
  readonly voiceId: string;
  /** Throws `TtsError`; never waits longer than the adapter's timeout. */
  synthesize(text: string): Promise<AudioAsset>;
}
