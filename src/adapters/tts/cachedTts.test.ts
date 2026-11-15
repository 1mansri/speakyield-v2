import { describe, expect, it } from "vitest";
import { InMemoryAudioStore } from "../audio/inMemoryAudioStore";
import { InMemoryTtsCacheRepo } from "../db/ttsCacheRepo";
import { CachedTts, speechHash } from "./cachedTts";
import { InMemoryTts } from "./inMemoryTts";

function setup(voice = "voice-a") {
  const tts = new InMemoryTts(voice);
  const store = new InMemoryAudioStore();
  const cache = new InMemoryTtsCacheRepo();
  return { tts, store, cache, speech: new CachedTts(tts, store, cache) };
}

describe("CachedTts", () => {
  it("synthesises once, stores under the hash, and serves the same address from the cache after", async () => {
    const { tts, store, cache, speech } = setup();
    const first = await speech.speak("नमस्ते");
    const second = await speech.speak("नमस्ते");
    const hash = speechHash("voice-a", "नमस्ते");
    expect(first).toEqual({ url: `memory://audio/${hash}.aac`, cached: false });
    expect(second).toEqual({ url: first.url, cached: true });
    expect(tts.spoken).toEqual(["नमस्ते"]);
    expect(store.files.has(`${hash}.aac`)).toBe(true);
    expect(cache.rows.get(hash)).toMatchObject({ text: "नमस्ते", voice: "voice-a", mime: "audio/aac" });
  });

  it("keys on voice and text together, so a new voice never plays old audio", () => {
    expect(speechHash("voice-a", "x")).not.toBe(speechHash("voice-b", "x"));
    expect(speechHash("voice-a", "x")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("records nothing when synthesis or storage fails, so the next turn tries again", async () => {
    const { tts, store, cache, speech } = setup();
    tts.failNext("timeout");
    await expect(speech.speak("एक")).rejects.toThrow();
    store.failNext = true;
    await expect(speech.speak("एक")).rejects.toThrow();
    expect(cache.rows.size).toBe(0);
    await expect(speech.speak("एक")).resolves.toMatchObject({ cached: false });
  });
});
