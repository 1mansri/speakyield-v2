import { audioContext } from "./audioContext";

/**
 * Short tones made on the phone (no file to download, so they work offline and play at once):
 * "listening" when the mic opens, "heard" the moment recording stops (docs/05 §1: ≤ 300 ms after
 * the end of speech), "miss" when nothing usable was heard. Each is under 300 ms.
 */
export type Earcon = "listening" | "heard" | "miss";

const TONES: Record<Earcon, { freqs: number[]; stepMs: number }> = {
  listening: { freqs: [660, 880], stepMs: 90 },
  heard: { freqs: [880, 660], stepMs: 90 },
  miss: { freqs: [440, 330], stepMs: 120 },
};

export function playEarcon(kind: Earcon): void {
  const ctx = audioContext();
  if (!ctx || ctx.state !== "running") return;
  const { freqs, stepMs } = TONES[kind];
  const start = ctx.currentTime + 0.01;
  freqs.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = start + (i * stepMs) / 1000;
    const t1 = t0 + stepMs / 1000;
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t1 + 0.02);
  });
}

/** A short buzz on Android so a tap is felt within 100 ms (docs/03); silently absent elsewhere. */
export function buzz(ms = 12): void {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Not supported (iOS) or blocked: the visual press state still shows.
  }
}
