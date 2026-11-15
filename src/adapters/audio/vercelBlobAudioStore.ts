import { put as blobPut } from "@vercel/blob";
import type { AudioAsset } from "@/core/domain/audio";
import type { AudioStore } from "@/core/ports/audioStore";

/**
 * Vercel Blob (D20), checked against vercel.com/docs/vercel-blob/using-blob-sdk on 15 Nov 2026:
 * `put(pathname, body, { access, token, contentType, cacheControlMaxAge, addRandomSuffix,
 * allowOverwrite, abortSignal })` returns `{ url, ... }`. The store is public, so the URL plays
 * directly in <audio> with no function in between. Keys are content hashes, so a key always holds
 * the same audio: the file is cached for a year and writing it again is allowed (a retry after a
 * half-finished turn must not fail). Works the same from the Docker standby (only the token is needed).
 */

type PutFn = (
  pathname: string,
  body: Blob,
  options: {
    access: "public";
    token: string;
    contentType: string;
    cacheControlMaxAge: number;
    addRandomSuffix: false;
    allowOverwrite: true;
    abortSignal: AbortSignal;
  },
) => Promise<{ url: string }>;

export interface VercelBlobAudioStoreOptions {
  token: string;
  /** Folder in the store, e.g. "tts". */
  prefix: string;
  timeoutMs: number;
  /** Injected in tests. */
  put?: PutFn;
}

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

export class VercelBlobAudioStore implements AudioStore {
  constructor(private readonly o: VercelBlobAudioStoreOptions) {}

  async put(key: string, asset: AudioAsset): Promise<string> {
    if (!/^[a-z0-9][a-z0-9._-]*$/i.test(key)) throw new Error("audio key must be a plain file name");
    const doPut: PutFn = this.o.put ?? ((p, b, opts) => blobPut(p, b, opts));
    const result = await doPut(`${this.o.prefix}/${key}`, new Blob([asset.bytes as Uint8Array<ArrayBuffer>], { type: asset.mime }), {
      access: "public",
      token: this.o.token,
      contentType: asset.mime,
      cacheControlMaxAge: ONE_YEAR_SECONDS,
      addRandomSuffix: false,
      allowOverwrite: true,
      abortSignal: AbortSignal.timeout(this.o.timeoutMs),
    });
    return result.url;
  }
}
