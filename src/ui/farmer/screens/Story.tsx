"use client";

import { useEffect, useRef, useState } from "react";
import type { StoryCue } from "@/ui/content/fixedAudio";
import { FIXED_AUDIO } from "@/ui/content/fixedAudio.generated";
import { STORY, STORY_LINES } from "@/ui/content/story";
import { audioPositionMs, playAudio, seekAudio, stopAudio } from "../audio/useAudioQueue";
import { CallHead } from "../call/CallHead";
import { Said } from "../call/Said";
import { SCENE_HEADS, SCENES, ThreeFaces } from "../story/scenes";

/** Without a story recording, each line stays this long. */
const SILENT_LINE_MS = 2_600;
/** A hand scroll counts as settled after this long without a scroll event (browsers without `scrollend`). */
const SETTLE_MS = 140;

function silentCues(): StoryCue[] {
  return STORY_LINES.map((l, i) => ({ scene: l.scene, startMs: i * SILENT_LINE_MS, endMs: (i + 1) * SILENT_LINE_MS - 400 }));
}

/** Index of each scene's first line in STORY_LINES. */
const SCENE_BASE = STORY.map((_, s) => STORY.slice(0, s).reduce((n, lines) => n + lines.length, 0));

/**
 * Screen 13 (docs/13 "The story", D47): one tall road of five call screens. It plays by itself: the
 * narration's clock picks the line, each line appears as its speaker's card, and a new scene's
 * first line scrolls the road up to that scene. It can be scrolled by hand (CSS scroll snap, one
 * scene per screen): where a hand scroll settles, the narration jumps to that scene's first line.
 * "आगे ▶" is always there; on the last scene it reads "भाव पूछिए ▶". The end of the narration, or
 * that button, goes to the crops.
 * Under reduced motion the scenes are stacked and still, and change by cross-fade.
 * Loaded as its own chunk while the welcome screen shows.
 */
export default function Story({ onDone }: { onDone: () => void }) {
  // A recording made for other lines is never played under these ones: the story then runs silently.
  const recorded = FIXED_AUDIO.story;
  const story = recorded && recorded.lines.map((l) => l.scene).join() === STORY_LINES.map((l) => l.scene).join() ? recorded : null;
  const cues = story ? story.lines : silentCues();
  const totalMs = story ? story.totalMs : cues.at(-1)!.endMs + 400;
  const firstCueOf = (scene: number) => Math.max(0, cues.findIndex((c) => c.scene === scene));

  // Reduced motion (docs/03): the scenes stay still and change by cross-fade instead of scrolling.
  const [still] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [cue, setCue] = useState(0);
  const [scene, setScene] = useState(0);
  const road = useRef<HTMLDivElement>(null);
  const live = useRef({ cue: 0, scene: 0, silent: !story, t0: 0, aimed: null as number | null, done: false });

  const finish = () => {
    if (live.current.done) return;
    live.current.done = true;
    stopAudio();
    onDone();
  };

  const position = () => (live.current.silent ? performance.now() - live.current.t0 : audioPositionMs());

  const jumpTo = (ms: number) => {
    if (live.current.silent) live.current.t0 = performance.now() - ms;
    else seekAudio(ms);
  };

  /** Moves the road to a scene; `aimed` marks the scroll as ours until it settles there. */
  const scrollToScene = (s: number) => {
    const el = road.current;
    live.current.scene = s;
    setScene(s);
    if (!el || still) return;
    live.current.aimed = s;
    el.scrollTo({ top: s * el.clientHeight, behavior: "smooth" });
  };

  /** The narration's line `i` is now playing. */
  const showCue = (i: number) => {
    live.current.cue = i;
    setCue(i);
  };

  // The clock: audio position (or a silent timer) → current line → scene.
  useEffect(() => {
    const state = live.current;
    let frame = 0;
    const startSilent = (fromMs: number) => {
      live.current.silent = true;
      live.current.t0 = performance.now() - fromMs;
    };
    if (story) {
      void playAudio(story.url).then((outcome) => {
        if (outcome === "ended") finish();
        else if (outcome === "error" && !live.current.done) startSilent(cues[live.current.cue]!.startMs);
      });
    } else startSilent(0);

    const tick = () => {
      const at = position();
      let i = 0;
      for (let k = 0; k < cues.length; k += 1) if (at >= cues[k]!.startMs) i = k;
      if (i !== live.current.cue) showCue(i);
      const s = cues[i]!.scene;
      if (s !== live.current.scene) scrollToScene(s);
      if (live.current.silent && at >= totalMs) return finish();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      if (!state.done) stopAudio();
    };
    // Runs once per showing of the story.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A hand scroll: where it settles, the narration follows.
  useEffect(() => {
    const el = road.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      const s = Math.max(0, Math.min(SCENES.length - 1, Math.round(el.scrollTop / Math.max(1, el.clientHeight))));
      if (live.current.aimed !== null) {
        if (s === live.current.aimed) live.current.aimed = null;
        return;
      }
      if (s === live.current.scene) return;
      live.current.scene = s;
      setScene(s);
      const first = firstCueOf(s);
      jumpTo(cues[first]!.startMs);
      showCue(first);
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(settle, SETTLE_MS);
    };
    // A finger or wheel during our own scroll hands the road back to the farmer.
    const takeOver = () => {
      live.current.aimed = null;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", settle);
    el.addEventListener("pointerdown", takeOver, { passive: true });
    el.addEventListener("wheel", takeOver, { passive: true });
    el.addEventListener("touchstart", takeOver, { passive: true });
    return () => {
      clearTimeout(timer);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", settle);
      el.removeEventListener("pointerdown", takeOver);
      el.removeEventListener("wheel", takeOver);
      el.removeEventListener("touchstart", takeOver);
    };
    // Bound once; reads live state through the ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const next = () => {
    const to = live.current.scene + 1;
    if (to >= SCENES.length) return finish();
    const first = firstCueOf(to);
    jumpTo(cues[first]!.startMs);
    showCue(first);
    scrollToScene(to);
  };

  const cueScene = cues[cue]!.scene;
  const last = scene === SCENES.length - 1;
  return (
    <div className="fa-screen fa-story" data-testid="story" data-still={still ? "true" : "false"}>
      <div className="fa-hem" aria-hidden="true" />
      <div className="fa-pips" aria-hidden="true">
        {SCENES.map((_, i) => (
          <i key={i} data-done={i <= scene ? "true" : "false"} />
        ))}
      </div>
      <div className="fa-story-road" ref={road} tabIndex={0} aria-label="कहानी: SpeakYield कैसे चलता है">
        {STORY.map((lines, s) => {
          const base = SCENE_BASE[s]!;
          // Lines of this scene already spoken: all of them for a scene behind, up to the cue for this one.
          const spoken = s < cueScene ? lines.length : s === cueScene ? cue - base + 1 : 0;
          const active = s === cueScene ? cue - base : -1;
          const Scene = SCENES[s]!;
          const cls = ["fa-scene", spoken >= 1 ? "c0" : "", spoken >= 2 ? "c1" : ""].join(" ").trim();
          const listening = lines[Math.max(0, active)]?.who === "farmer";
          const cards = lines.map((l, k) => (
            <Said key={k} who={l.who === "phone" ? "agent" : "you"} shown={k < spoken} on={k === active}>
              {l.text}
            </Said>
          ));
          return (
            <section key={s} className={cls} data-current={s === scene ? "true" : "false"} aria-hidden={s !== scene}>
              {SCENE_HEADS[s]!.kind === "three" ? (
                <CallHead hem={false} faces={<ThreeFaces />} name="आप, AI एजेंट और ख़रीदार" status="जाँचा-परखा ख़रीदार ✓" />
              ) : (
                <CallHead hem={false} status={listening ? "सुन रही है" : "बोल रही है"} listening={listening} />
              )}
              <div className="fa-scene-body">
                <Scene cards={cards} />
              </div>
            </section>
          );
        })}
      </div>
      <p className="fa-visually-hidden" aria-live="polite">
        {STORY_LINES[cue]?.text}
      </p>
      <div className="fa-story-foot">
        <button type="button" className={last ? "fa-btn fa-btn-main" : "fa-btn fa-btn-next"} onClick={next} data-testid="story-next">
          {last ? "भाव पूछिए ▶" : "आगे ▶"}
        </button>
      </div>
    </div>
  );
}
