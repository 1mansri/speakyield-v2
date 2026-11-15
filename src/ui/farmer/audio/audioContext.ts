/**
 * One Web Audio context for the farmer app: the recorder's level meter and the earcons share it.
 * Browsers start it suspended until a tap, so `unlockAudioContext` is called inside the first tap.
 */
let ctx: AudioContext | null = null;

type WindowWithWebkit = Window & { webkitAudioContext?: typeof AudioContext };

export function audioContext(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as WindowWithWebkit).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Call from inside a tap handler. */
export function unlockAudioContext(): void {
  const c = audioContext();
  if (c && c.state === "suspended") void c.resume().catch(() => undefined);
}
