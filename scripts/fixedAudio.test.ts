import { describe, expect, it } from "vitest";
import { speechHash } from "@/adapters/tts/cachedTts";
import { sarvamVoiceId } from "@/adapters/tts/sarvamTts";
import { config } from "@/composition/config";
import { FIXED_AUDIO } from "@/ui/content/fixedAudio.generated";
import { PHRASES, type PhraseId } from "@/ui/content/phrases";
import { STORY, STORY_LINES, STORY_MAX_MS } from "@/ui/content/story";
import { storyHash } from "./tts-pregenerate";

/**
 * The pre-generated audio must say what the app shows. If this fails, a phrase, the story or the
 * voice changed: run `pnpm tts:pregenerate` and commit src/ui/content/fixedAudio.generated.ts.
 */
describe("pre-generated speech matches the current text and voice", () => {
  const voiceId = sarvamVoiceId(config.sarvam.tts);

  it("was made with the configured voice", () => {
    expect(FIXED_AUDIO.voiceId).toBe(voiceId);
  });

  it.each(Object.keys(PHRASES) as PhraseId[])("phrase %s", (id) => {
    expect(FIXED_AUDIO.phrases[id]?.hash).toBe(speechHash(voiceId, PHRASES[id]));
    expect(FIXED_AUDIO.phrases[id]?.url).toMatch(/^https:\/\//);
  });

  it("story: same lines, one cue per line, within 25 s, bed at least 15 dB under the voice, room left for the drawings", () => {
    const story = FIXED_AUDIO.story;
    expect(story?.hash).toBe(storyHash(voiceId));
    expect(story?.sceneStartsMs).toHaveLength(STORY.length);
    expect(story?.lines.map((l) => l.scene)).toEqual(STORY_LINES.map((l) => l.scene));
    expect(story!.totalMs).toBeLessThanOrEqual(STORY_MAX_MS);
    expect(story!.bedBelowLu).toBeGreaterThanOrEqual(15);
    expect(story!.bytes).toBeLessThanOrEqual(120 * 1024);
  });
});
