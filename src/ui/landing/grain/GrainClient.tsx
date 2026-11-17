"use client";

import { useEffect } from "react";
import { createVoice, type StoryAudio } from "./voice";

export type { StoryCue } from "./voice";

const COOKIE = "sy_lang";

/**
 * The home page's behaviour (D44), mounted once inside `.gp`:
 * - the language switch (no reload; remembered in a cookie the server reads next time);
 * - the mic: the app's real voice, with a subtitle in the page's language;
 * - the grain stage (GSAP and three.js, loaded after the page has shown; any failure leaves the
 *   plain page, which already carries every word).
 */
export function GrainClient({ story }: { story: StoryAudio | null }) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".gp");
    return root ? attach(root, story) : undefined;
  }, [story]);
  return null;
}

/**
 * One set-up per page, however often React mounts the component: a remount within the same tick
 * (React's development double mount) keeps the running set-up instead of tearing it down and
 * starting a second engine on the same canvas.
 */
let current: { root: HTMLElement; refs: number; timer: number; teardown: () => void } | null = null;

function attach(root: HTMLElement, story: StoryAudio | null): () => void {
  if (current && current.root === root) {
    window.clearTimeout(current.timer);
    current.refs += 1;
  } else {
    current?.teardown();
    current = { root, refs: 1, timer: 0, teardown: setUp(root, story) };
  }
  const mine = current;
  return () => {
    mine.refs -= 1;
    if (mine.refs > 0) return;
    mine.timer = window.setTimeout(() => {
      mine.teardown();
      if (current === mine) current = null;
    }, 0);
  };
}

function setUp(root: HTMLElement, story: StoryAudio | null): () => void {
  root.classList.remove("no-js");
  const off: (() => void)[] = [];

  // ---- language ----
  const setLang = (lang: "hi" | "en") => {
    root.dataset.lang = lang;
    document.documentElement.lang = lang;
    document.cookie = `${COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
    root.querySelectorAll<HTMLElement>("[data-lang-set]").forEach((a) => {
      if (a.dataset.langSet === lang) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    root.querySelectorAll<HTMLElement>("[data-aria-hi]").forEach((el) => {
      el.setAttribute("aria-label", el.dataset[lang === "hi" ? "ariaHi" : "ariaEn"] ?? "");
    });
    window.dispatchEvent(new CustomEvent("sy:lang", { detail: { lang } }));
  };
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest<HTMLElement>("[data-lang-set]");
    if (!a) return;
    e.preventDefault();
    setLang(a.dataset.langSet === "en" ? "en" : "hi");
  };
  root.addEventListener("click", onClick);
  off.push(() => root.removeEventListener("click", onClick));
  const url = new URL(window.location.href);
  if (url.searchParams.has("lang")) {
    setLang(url.searchParams.get("lang") === "en" ? "en" : "hi");
    url.searchParams.delete("lang");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  // ---- voice ----
  const voice = createVoice(story ?? { url: "", cues: [], envelope: false, segment: [0, 0] });
  const mic = root.querySelector<HTMLButtonElement>("[data-voice]");
  const sub = root.querySelector<HTMLElement>("[data-voice-sub]");
  let raf = 0;
  const subtitle = () => {
    const line = voice.line();
    if (sub) {
      const text = line ? line[root.dataset.lang === "en" ? "en" : "hi"] : "";
      if (sub.textContent !== text) sub.textContent = text;
      sub.dataset.who = line?.who ?? "";
    }
    if (voice.playing) raf = requestAnimationFrame(subtitle);
  };
  const onMic = () => voice.toggle();
  mic?.addEventListener("click", onMic);
  off.push(() => mic?.removeEventListener("click", onMic));
  off.push(
    voice.onChange((state) => {
      const on = state === "play";
      mic?.setAttribute("aria-pressed", String(on));
      if (on) root.dataset.voice = "playing";
      else delete root.dataset.voice;
      cancelAnimationFrame(raf);
      if (on) subtitle();
      else if (sub) sub.textContent = "";
    }),
  );
  off.push(() => voice.stop());

  // ---- the grain ----
  let stopGrain: (() => void) | null = null;
  let cancelled = false;
  import("./engine")
    .then(({ startGrain }) => startGrain(root, voice))
    .then((stopFn) => {
      if (cancelled) stopFn();
      else stopGrain = stopFn;
    })
    .catch((error: unknown) => {
      root.classList.add("no-gl");
      console.warn("The grain could not start; the plain page is shown.", error);
    });

  return () => {
    cancelled = true;
    cancelAnimationFrame(raf);
    off.forEach((f) => f());
    stopGrain?.();
  };
}
