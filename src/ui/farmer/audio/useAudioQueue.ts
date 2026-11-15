"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * One shared <audio> element plays every reply (docs/05 §1, RESEARCH.md §8.5): browsers allow
 * sound only after a tap, so the element is "unlocked" by playing silence inside the first tap and
 * then reused. A new clip replaces the one playing; `play` resolves when the clip ends or stops.
 */

/** 50 ms of silence, 8 kHz 8-bit mono WAV (the smallest clip every browser plays). */
const SILENCE =
  "data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA";

type Outcome = "ended" | "error" | "stopped";

let element: HTMLAudioElement | null = null;
let settle: ((o: Outcome) => void) | null = null;
const listeners = new Set<(speaking: boolean) => void>();

function setSpeaking(speaking: boolean) {
  for (const l of listeners) l(speaking);
}

function finish(outcome: Outcome) {
  const s = settle;
  settle = null;
  setSpeaking(false);
  s?.(outcome);
}

function audioElement(): HTMLAudioElement {
  if (element) return element;
  element = new Audio();
  element.preload = "auto";
  element.addEventListener("ended", () => finish("ended"));
  element.addEventListener("error", () => {
    if (settle) finish("error");
  });
  return element;
}

/** Call inside the first tap ("शुरू करें"). */
export function unlockAudio(): void {
  const el = audioElement();
  if (el.dataset.unlocked) return;
  el.src = SILENCE;
  void el
    .play()
    .then(() => {
      el.dataset.unlocked = "1";
    })
    .catch(() => undefined);
}

export function stopAudio(): void {
  if (!element || !settle) return;
  element.pause();
  finish("stopped");
}

/** Plays one clip; resolves "ended", "error" (bad URL, blocked) or "stopped" (replaced or stopped). */
export function playAudio(url: string): Promise<Outcome> {
  const el = audioElement();
  stopAudio();
  return new Promise<Outcome>((resolve) => {
    settle = resolve;
    setSpeaking(true);
    el.src = url;
    el.play().catch(() => {
      if (settle === resolve) finish("error");
    });
  });
}

/** Where the playing clip is, in ms (the story follows its scenes with this). */
export function audioPositionMs(): number {
  return element && settle ? element.currentTime * 1000 : 0;
}

/** Jumps within the playing clip ("आगे ▶" in the story). */
export function seekAudio(ms: number): void {
  if (element && settle) element.currentTime = ms / 1000;
}

/** Warms the browser cache for a clip that will be needed soon (story, fixed phrases). */
export function prefetchAudio(url: string): void {
  try {
    void fetch(url, { mode: "cors", credentials: "omit" }).catch(() => undefined);
  } catch {
    // Prefetch is only an optimisation.
  }
}

/** React view of the shared element: whether a clip is playing (the mic is disabled meanwhile). */
export function useAudioQueue() {
  const [speaking, setSpeakingState] = useState(false);
  useEffect(() => {
    listeners.add(setSpeakingState);
    return () => {
      listeners.delete(setSpeakingState);
    };
  }, []);
  return {
    speaking,
    play: useCallback((url: string) => playAudio(url), []),
    stop: useCallback(() => stopAudio(), []),
  };
}
