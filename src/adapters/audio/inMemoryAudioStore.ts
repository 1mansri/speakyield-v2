import type { AudioAsset } from "@/core/domain/audio";
import type { AudioStore } from "@/core/ports/audioStore";

/** Fake audio store: keeps bytes in a map and hands out `memory://` addresses. */
export class InMemoryAudioStore implements AudioStore {
  readonly files = new Map<string, AudioAsset>();
  failNext = false;

  async put(key: string, asset: AudioAsset): Promise<string> {
    if (this.failNext) {
      this.failNext = false;
      throw new Error("fake audio store failure");
    }
    if (!/^[a-z0-9][a-z0-9._-]*$/i.test(key)) throw new Error("audio key must be a plain file name");
    this.files.set(key, { ...asset, bytes: asset.bytes.slice() });
    return `memory://audio/${key}`;
  }
}
