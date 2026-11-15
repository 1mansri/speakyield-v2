import type { AudioClip } from "@/core/domain/audio";
import { SttError, type SpeechToText, type SttFailure, type SttHint, type Transcript } from "@/core/ports/speechToText";

/**
 * Fake speech-to-text: answers with scripted transcripts in order, or fails as told.
 * Passes the same contract test as the Sarvam adapter.
 */
export class InMemoryStt implements SpeechToText {
  readonly vendor = "in-memory";
  readonly calls: { clip: AudioClip; hint: SttHint }[] = [];
  private failure: SttFailure | null = null;

  constructor(private readonly transcripts: string[] = []) {}

  /** Queue the next transcript. */
  say(text: string): this {
    this.transcripts.push(text);
    return this;
  }

  failNext(kind: SttFailure): this {
    this.failure = kind;
    return this;
  }

  async transcribe(clip: AudioClip, hint: SttHint): Promise<Transcript> {
    this.calls.push({ clip, hint });
    if (this.failure) {
      const kind = this.failure;
      this.failure = null;
      throw new SttError(kind, `fake STT failure: ${kind}`);
    }
    if (clip.bytes.length === 0) throw new SttError("rejected", "empty clip");
    return { text: (this.transcripts.shift() ?? "").trim(), vendor: this.vendor };
  }
}
