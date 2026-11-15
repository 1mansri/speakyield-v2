import type { ReplySpeech } from "@/core/ports/replySpeech";

export class SpeechTimeoutError extends Error {
  constructor(ms: number) {
    super(`reply speech took longer than ${ms} ms`);
    this.name = "SpeechTimeoutError";
  }
}

/**
 * One limit for the whole speech step (cache lookup, synthesis, upload, cache row), so a slow
 * vendor costs the farmer at most this long; past it the card is sent without audio (docs/02).
 * The work still finishes in the background and is cached for the next farmer.
 */
export class TimeLimitedSpeech implements ReplySpeech {
  constructor(
    private readonly inner: ReplySpeech,
    private readonly limitMs: number,
  ) {}

  speak(text: string): Promise<{ url: string; cached: boolean }> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new SpeechTimeoutError(this.limitMs)), this.limitMs);
    });
    const work = this.inner.speak(text);
    work.catch(() => undefined);
    return Promise.race([work, limit]).finally(() => clearTimeout(timer));
  }
}
