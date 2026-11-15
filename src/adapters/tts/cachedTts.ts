import { createHash } from "node:crypto";
import type { AudioStore } from "@/core/ports/audioStore";
import type { ReplySpeech } from "@/core/ports/replySpeech";
import type { TextToSpeech } from "@/core/ports/textToSpeech";
import type { TtsCacheRepo } from "@/core/ports/ttsCacheRepo";

/**
 * The caching decorator (docs/05 §6): hash = sha256(voice + text). A hit returns the stored address
 * (one statement); a miss synthesises, stores the audio under the hash, records the row, and returns
 * the address. The same price sentence is synthesised once for everyone that day.
 */
export function speechHash(voiceId: string, text: string): string {
  return createHash("sha256").update(`${voiceId}\n${text}`, "utf8").digest("hex");
}

export class CachedTts implements ReplySpeech {
  constructor(
    private readonly tts: TextToSpeech,
    private readonly store: AudioStore,
    private readonly cache: TtsCacheRepo,
  ) {}

  async speak(text: string): Promise<{ url: string; cached: boolean }> {
    const hash = speechHash(this.tts.voiceId, text);
    const hit = await this.cache.find(hash);
    if (hit) return { url: hit, cached: true };

    const asset = await this.tts.synthesize(text);
    const url = await this.store.put(`${hash}.${asset.extension}`, asset);
    await this.cache.save({ hash, mime: asset.mime, url, text, voice: this.tts.voiceId });
    return { url, cached: false };
  }
}
