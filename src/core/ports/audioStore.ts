import type { AudioAsset } from "../domain/audio";

/** Where synthesised speech is kept and served from (D20). */
export interface AudioStore {
  /**
   * Stores the audio under `key` and returns its public, cacheable address. The same key always
   * holds the same audio, so storing it again is harmless.
   */
  put(key: string, asset: AudioAsset): Promise<string>;
}
