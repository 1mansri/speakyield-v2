import { z } from "zod";
import type { AudioAsset } from "@/core/domain/audio";
import { TtsError, type TextToSpeech } from "@/core/ports/textToSpeech";

/**
 * Sarvam Bulbul text-to-speech, REST (docs.sarvam.ai, checked 15 Nov 2026):
 * POST {baseUrl}/text-to-speech, JSON, header `api-subscription-key`. Fields used: `text` (≤ 2500
 * characters on bulbul:v3), `language_code`, `model`, `speaker`, `pace`, `speech_sample_rate`,
 * `output_audio_codec`. Response `{ request_id, audios: [base64] }`.
 * Format choice (measured 15 Nov 2026): MP3 comes back at 128 kbps whatever the sample rate (an
 * 8 s answer is 128 KB); AAC at 16 kHz is about 75 kbps (69 KB), inside the 80 KB reply budget
 * (docs/12 §5). Opus is listed but refused for bulbul:v3.
 */

export interface SarvamTtsOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  speaker: string;
  pace: number;
  sampleRateHz: number;
  codec: "aac" | "mp3" | "wav";
  timeoutMs: number;
  fetch?: typeof fetch;
}

const responseSchema = z.object({ audios: z.array(z.string().min(1)).min(1), request_id: z.string().nullable().optional() });

const FORMAT = {
  aac: { mime: "audio/aac", extension: "aac" },
  mp3: { mime: "audio/mpeg", extension: "mp3" },
  wav: { mime: "audio/wav", extension: "wav" },
} as const;

const MAX_CHARS = 2_500;

/** The cache key's voice part; computable without a key, so tests can check pregenerated hashes. */
export function sarvamVoiceId(o: Pick<SarvamTtsOptions, "model" | "speaker" | "pace" | "codec" | "sampleRateHz">): string {
  return ["sarvam", o.model, o.speaker, `pace${o.pace}`, `${o.codec}${o.sampleRateHz}`].join(":");
}

export class SarvamTts implements TextToSpeech {
  readonly voiceId: string;

  constructor(private readonly o: SarvamTtsOptions) {
    this.voiceId = sarvamVoiceId(o);
  }

  async synthesize(text: string): Promise<AudioAsset> {
    if (text.trim() === "" || text.length > MAX_CHARS) throw new TtsError("rejected", `text must be 1–${MAX_CHARS} characters`);
    const doFetch = this.o.fetch ?? fetch;
    let response: Response;
    try {
      response = await doFetch(`${this.o.baseUrl}/text-to-speech`, {
        method: "POST",
        headers: { "api-subscription-key": this.o.apiKey, "content-type": "application/json" },
        body: JSON.stringify({
          text,
          language_code: "hi-IN",
          model: this.o.model,
          speaker: this.o.speaker,
          pace: this.o.pace,
          speech_sample_rate: this.o.sampleRateHz,
          output_audio_codec: this.o.codec,
        }),
        signal: AbortSignal.timeout(this.o.timeoutMs),
      });
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (name === "TimeoutError" || name === "AbortError") throw new TtsError("timeout", `Sarvam TTS took longer than ${this.o.timeoutMs} ms`);
      throw new TtsError("unavailable", "Sarvam TTS could not be reached");
    }
    if (!response.ok) {
      throw new TtsError(response.status === 400 || response.status === 422 ? "rejected" : "unavailable", `Sarvam TTS answered HTTP ${response.status}`);
    }
    const parsed = responseSchema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) throw new TtsError("unavailable", "Sarvam TTS returned an unexpected body");
    const bytes = new Uint8Array(Buffer.from(parsed.data.audios.join(""), "base64"));
    if (bytes.length === 0) throw new TtsError("unavailable", "Sarvam TTS returned no audio");
    return { bytes, ...FORMAT[this.o.codec] };
  }
}
