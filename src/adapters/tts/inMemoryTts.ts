import type { AudioAsset } from "@/core/domain/audio";
import { TtsError, type TextToSpeech } from "@/core/ports/textToSpeech";

/** Fake text-to-speech: the text's UTF-8 bytes as "audio". Same contract test as Sarvam's. */
export class InMemoryTts implements TextToSpeech {
  readonly voiceId: string;
  readonly spoken: string[] = [];
  private failure: TtsError["kind"] | null = null;

  constructor(voiceId = "fake:voice") {
    this.voiceId = voiceId;
  }

  failNext(kind: TtsError["kind"]): this {
    this.failure = kind;
    return this;
  }

  async synthesize(text: string): Promise<AudioAsset> {
    if (this.failure) {
      const kind = this.failure;
      this.failure = null;
      throw new TtsError(kind, `fake TTS failure: ${kind}`);
    }
    if (text.trim() === "" || text.length > 2_500) throw new TtsError("rejected", "bad text");
    this.spoken.push(text);
    return { bytes: new TextEncoder().encode(text), mime: "audio/aac", extension: "aac" };
  }
}
