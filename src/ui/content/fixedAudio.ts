import type { PhraseId } from "./phrases";

/** One story line's place in the story audio: its scene, and when its words start and end. */
export interface StoryCue {
  scene: number;
  startMs: number;
  endMs: number;
}

/** Shape of `fixedAudio.generated.ts`, written by `pnpm tts:pregenerate`. */
export interface FixedAudio {
  voiceId: string;
  phrases: Partial<Record<PhraseId, { hash: string; url: string }>>;
  story: {
    hash: string;
    url: string;
    bytes: number;
    sceneStartsMs: readonly number[];
    /** One cue per line of `STORY_LINES`, in order. */
    lines: readonly StoryCue[];
    totalMs: number;
    /** Measured loudness gap between the narration and the background bed, in LU. */
    bedBelowLu: number;
  } | null;
}
