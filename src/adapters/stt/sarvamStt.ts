import { z } from "zod";
import type { AudioClip } from "@/core/domain/audio";
import { SttError, type SpeechToText, type SttHint, type Transcript } from "@/core/ports/speechToText";

/**
 * Sarvam speech-to-text, REST, one clip per request (docs.sarvam.ai, checked 15 Nov 2026):
 * POST {baseUrl}/speech-to-text, multipart, header `api-subscription-key`. Fields: `file`,
 * `model` (saaras:v4 is the current default), `mode` (transcribe), `language_code`, and `keyterms`
 * (a JSON array, at most 50 items of at most 64 characters, saaras:v4 only). Accepts WebM/Opus
 * and MP4 among others; real-time REST takes at most 30 s of audio. Response:
 * `{ request_id, transcript, language_code, ... }`; errors `{ error: { message, code } }`.
 */

export interface SarvamSttOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  mode: string;
  timeoutMs: number;
  /** Injected in tests; the global fetch otherwise. */
  fetch?: typeof fetch;
}

const responseSchema = z.object({
  transcript: z.string(),
  request_id: z.string().nullable().optional(),
  language_code: z.string().nullable().optional(),
});

const MAX_KEYTERMS = 50;
const MAX_KEYTERM_LENGTH = 64;

function extensionFor(mime: string): string {
  const base = mime.split(";")[0]!.trim().toLowerCase();
  if (base === "audio/webm") return "webm";
  if (base === "audio/mp4" || base === "audio/m4a" || base === "audio/x-m4a") return "m4a";
  if (base === "audio/ogg") return "ogg";
  if (base === "audio/wav" || base === "audio/x-wav") return "wav";
  return "bin";
}

export class SarvamStt implements SpeechToText {
  readonly vendor = "sarvam";

  constructor(private readonly options: SarvamSttOptions) {}

  async transcribe(clip: AudioClip, hint: SttHint): Promise<Transcript> {
    const { apiKey, baseUrl, model, mode, timeoutMs } = this.options;
    const doFetch = this.options.fetch ?? fetch;

    const form = new FormData();
    const baseMime = clip.mime.split(";")[0]!.trim();
    form.append("file", new Blob([clip.bytes as Uint8Array<ArrayBuffer>], { type: baseMime }), `clip.${extensionFor(clip.mime)}`);
    form.append("model", model);
    form.append("mode", mode);
    form.append("language_code", hint.languageCode);
    const keyterms = [...new Set(hint.keyterms.filter((k) => k.length > 0 && k.length <= MAX_KEYTERM_LENGTH))].slice(0, MAX_KEYTERMS);
    if (keyterms.length > 0) form.append("keyterms", JSON.stringify(keyterms));

    let response: Response;
    try {
      response = await doFetch(`${baseUrl}/speech-to-text`, {
        method: "POST",
        headers: { "api-subscription-key": apiKey },
        body: form,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (name === "TimeoutError" || name === "AbortError") throw new SttError("timeout", `Sarvam STT took longer than ${timeoutMs} ms`);
      throw new SttError("unavailable", "Sarvam STT could not be reached");
    }

    if (!response.ok) {
      // 400/422: the clip itself was refused. 403 (key), 429 (quota) and 5xx: the vendor is unusable now.
      const kind = response.status === 400 || response.status === 422 ? "rejected" : "unavailable";
      throw new SttError(kind, `Sarvam STT answered HTTP ${response.status}`);
    }

    const parsed = responseSchema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) throw new SttError("unavailable", "Sarvam STT returned an unexpected body");
    return { text: parsed.data.transcript.trim(), vendor: this.vendor };
  }
}
