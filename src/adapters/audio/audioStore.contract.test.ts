import { describe, expect, it } from "vitest";
import type { AudioAsset } from "@/core/domain/audio";
import type { AudioStore } from "@/core/ports/audioStore";
import { InMemoryAudioStore } from "./inMemoryAudioStore";
import { VercelBlobAudioStore } from "./vercelBlobAudioStore";

/** Stands in for @vercel/blob's put(): keeps objects by pathname, as a public store would. */
function fakeBlob() {
  const objects = new Map<string, { bytes: number; options: Record<string, unknown> }>();
  const put = async (pathname: string, body: Blob, options: Record<string, unknown>) => {
    if (objects.has(pathname) && options.allowOverwrite !== true) throw new Error("blob already exists");
    objects.set(pathname, { bytes: body.size, options });
    return { url: `https://store.public.blob.vercel-storage.com/${pathname}` };
  };
  return { put, objects };
}

const blob = fakeBlob();

const harnesses: Record<string, () => AudioStore> = {
  "vercel-blob": () => new VercelBlobAudioStore({ token: "vercel_blob_rw_test", prefix: "tts", timeoutMs: 1_000, put: blob.put }),
  "in-memory": () => new InMemoryAudioStore(),
};

const asset: AudioAsset = { bytes: new Uint8Array([1, 2, 3]), mime: "audio/aac", extension: "aac" };

for (const [name, make] of Object.entries(harnesses)) {
  describe(`audio store contract: ${name}`, () => {
    it("returns an address for the stored audio", async () => {
      const url = await make().put("abc123.aac", asset);
      expect(url).toMatch(/abc123\.aac$/);
    });

    it("accepts the same key twice (a retried turn), returning the same address", async () => {
      const store = make();
      expect(await store.put("same.aac", asset)).toBe(await store.put("same.aac", asset));
    });

    it.each(["../x.aac", "a/b.aac", ""])("refuses a key that is not a plain file name: %j", async (key) => {
      await expect(make().put(key, asset)).rejects.toThrow();
    });
  });
}

describe("Vercel Blob options", () => {
  it("stores publicly under the prefix, with the audio type, a year's cache and no random suffix", async () => {
    await harnesses["vercel-blob"]!().put("h1.aac", asset);
    const stored = blob.objects.get("tts/h1.aac")!;
    expect(stored.bytes).toBe(3);
    expect(stored.options).toMatchObject({ access: "public", contentType: "audio/aac", cacheControlMaxAge: 31_536_000, addRandomSuffix: false, allowOverwrite: true });
  });
});
