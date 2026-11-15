"use client";

import { useCallback, useRef, useState } from "react";
import { audioContext } from "./audioContext";

/**
 * Microphone capture for one spoken turn (docs/05 §1, RESEARCH.md §8.4):
 * - MediaRecorder with the first MIME type the browser supports (Opus in WebM, else MP4); the real
 *   type is sent with the clip. Opus at a speech bitrate keeps a 15 s clip under 60 KB (docs/12 §5).
 * - An AnalyserNode gives the input level: it drives the mic ring and the auto-stop.
 * - Auto-stop: `endSilenceMs` of quiet after speech has started, or `maxMs`; if no speech starts
 *   within `startWaitMs`, the turn ends as "no_speech" (not an error: the app offers help and taps).
 * The microphone is released after every clip so the phone's mic indicator goes off.
 */

const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"] as const;
const BITS_PER_SECOND = 24_000;
/** Speech must stay above the threshold this long to count as started (ignores clicks). */
const SPEECH_START_MS = 150;

export interface ListenTimings {
  endSilenceMs: number;
  startWaitMs: number;
  maxMs: number;
}

export interface Clip {
  blob: Blob;
  mime: string;
  durationMs: number;
}

export type RecordOutcome =
  | { kind: "clip"; clip: Clip }
  | { kind: "no_speech" }
  | { kind: "cancelled" }
  /** The farmer or the browser refused the microphone. */
  | { kind: "denied" }
  /** No microphone, no MediaRecorder, or no supported format: tap-only mode. */
  | { kind: "unavailable" };

export function recordingMime(): string | null {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") return null;
  if (!navigator.mediaDevices?.getUserMedia) return null;
  return MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}

/** "granted" | "denied" | "prompt", or "unknown" where the Permissions API cannot tell. */
export async function micPermission(): Promise<PermissionState | "unknown"> {
  try {
    const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
    return status.state;
  } catch {
    return "unknown";
  }
}

type Stopper = (reason: "done" | "no_speech" | "cancelled") => void;

export function useRecorder() {
  const [listening, setListening] = useState(false);
  /** 0–1, updated every animation frame while listening; read it in rAF, not in render. */
  const level = useRef(0);
  const stopper = useRef<Stopper | null>(null);

  const record = useCallback(async (t: ListenTimings): Promise<RecordOutcome> => {
    const mime = recordingMime();
    if (!mime) return { kind: "unavailable" };

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, sampleRate: 16_000, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      return name === "NotAllowedError" || name === "SecurityError" ? { kind: "denied" } : { kind: "unavailable" };
    }

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: BITS_PER_SECOND });
    } catch {
      stream.getTracks().forEach((track) => track.stop());
      return { kind: "unavailable" };
    }

    const ctx = audioContext();
    if (ctx?.state === "suspended") await ctx.resume().catch(() => undefined);
    const source = ctx?.createMediaStreamSource(stream);
    const analyser = ctx?.createAnalyser();
    if (source && analyser) {
      analyser.fftSize = 1024;
      source.connect(analyser);
    }
    const samples = new Float32Array(analyser?.fftSize ?? 0);

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    setListening(true);
    const startedAt = performance.now();

    return new Promise<RecordOutcome>((resolve) => {
      let frame = 0;
      let speechMs = 0;
      // No analyser means no level to judge by: record until the farmer stops or the hard cap.
      let speaking = !analyser;
      let quietSince: number | null = null;
      let noiseFloor = 0.01;
      let last = startedAt;
      let ending: "done" | "no_speech" | "cancelled" | null = null;

      const cleanup = () => {
        cancelAnimationFrame(frame);
        source?.disconnect();
        stream.getTracks().forEach((track) => track.stop());
        level.current = 0;
        stopper.current = null;
        setListening(false);
      };

      recorder.onstop = () => {
        const durationMs = Math.round(performance.now() - startedAt);
        cleanup();
        if (ending === "cancelled") return resolve({ kind: "cancelled" });
        if (ending === "no_speech" || chunks.length === 0) return resolve({ kind: "no_speech" });
        resolve({ kind: "clip", clip: { blob: new Blob(chunks, { type: recorder.mimeType || mime }), mime: recorder.mimeType || mime, durationMs } });
      };

      const stop: Stopper = (reason) => {
        if (ending) return;
        ending = reason;
        if (recorder.state !== "inactive") recorder.stop();
        else recorder.onstop?.(new Event("stop"));
      };
      stopper.current = stop;

      const tick = (now: number) => {
        const dt = now - last;
        last = now;
        let rms = 0;
        if (analyser) {
          analyser.getFloatTimeDomainData(samples);
          let sum = 0;
          for (const s of samples) sum += s * s;
          rms = Math.sqrt(sum / samples.length);
        }
        // The floor follows the room's quiet level slowly upward and quickly downward.
        noiseFloor = rms < noiseFloor ? rms * 0.5 + noiseFloor * 0.5 : noiseFloor * 0.995 + rms * 0.005;
        const threshold = Math.max(0.015, noiseFloor * 2.5);
        const loud = rms > threshold;
        level.current = level.current * 0.6 + Math.min(1, rms * 8) * 0.4;

        if (loud) {
          speechMs += dt;
          quietSince = null;
          if (speechMs >= SPEECH_START_MS) speaking = true;
        } else if (speaking) {
          quietSince ??= now;
          if (now - quietSince >= t.endSilenceMs) return stop("done");
        } else {
          speechMs = Math.max(0, speechMs - dt);
        }
        const elapsed = now - startedAt;
        if (!speaking && elapsed >= t.startWaitMs) return stop("no_speech");
        if (elapsed >= t.maxMs) return stop("done");
        frame = requestAnimationFrame(tick);
      };

      recorder.start(250);
      // Without an analyser (old WebView) the clip still records and stops at the hard cap.
      frame = requestAnimationFrame(tick);
    });
  }, []);

  /** The farmer tapped stop: send what was said so far. */
  const finish = useCallback(() => stopper.current?.("done"), []);
  /** ✕: discard the clip. */
  const cancel = useCallback(() => stopper.current?.("cancelled"), []);

  return { record, finish, cancel, listening, level };
}
