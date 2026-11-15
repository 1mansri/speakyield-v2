import type { PhraseId } from "./phrases";

/** Shape of `fixedAudio.generated.ts`, written by `pnpm tts:pregenerate`. */
export interface FixedAudio {
  voiceId: string;
  phrases: Partial<Record<PhraseId, { hash: string; url: string }>>;
  story: { hash: string; url: string; bytes: number; sceneStartsMs: readonly number[]; totalMs: number } | null;
}
