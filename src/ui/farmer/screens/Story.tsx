"use client";

import { useEffect, useRef, useState } from "react";
import { FIXED_AUDIO } from "@/ui/content/fixedAudio.generated";
import { STORY_SCENES } from "@/ui/content/story";
import { audioPositionMs, playAudio, seekAudio, stopAudio } from "../audio/useAudioQueue";
import { SCENES } from "./StoryScenes";

/** Without audio (failed or switched off), each scene stays this long. */
const SILENT_SCENE_MS = 5_500;

/**
 * Screen 13: four drawn scenes following one spoken story of about 20 seconds (D29, D30). The scene
 * follows the audio's position; "आगे ▶" is always there, so nobody is trapped. This component is
 * loaded on its own while the welcome screen shows, so it costs the first paint nothing.
 */
export default function Story({ onDone }: { onDone: () => void }) {
  const [scene, setScene] = useState(0);
  const done = useRef(false);
  const story = FIXED_AUDIO.story;

  const finish = () => {
    if (done.current) return;
    done.current = true;
    stopAudio();
    onDone();
  };

  useEffect(() => {
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startSilent = () => {
      const started = performance.now();
      const tick = () => {
        const i = Math.floor((performance.now() - started) / SILENT_SCENE_MS);
        if (i >= SCENES.length) return finish();
        setScene((s) => Math.max(s, i));
        timer = setTimeout(tick, 250);
      };
      tick();
    };
    if (!story) {
      startSilent();
    } else {
      void playAudio(story.url).then((outcome) => {
        cancelAnimationFrame(frame);
        if (outcome === "ended") finish();
        else if (outcome === "error") startSilent();
      });
      const follow = () => {
        const at = audioPositionMs();
        let i = 0;
        story.sceneStartsMs.forEach((start, k) => {
          if (at >= start) i = k;
        });
        setScene((s) => (i > s ? i : s));
        frame = requestAnimationFrame(follow);
      };
      frame = requestAnimationFrame(follow);
    }
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
    // Runs once per showing of the story.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const next = () => {
    if (scene >= SCENES.length - 1) return finish();
    const to = scene + 1;
    setScene(to);
    if (story) seekAudio(story.sceneStartsMs[to] ?? 0);
  };

  const Scene = SCENES[scene]!;
  return (
    <div className="fa-screen fa-story" data-testid="story">
      <div className="fa-progress" aria-hidden="true">
        {SCENES.map((_, i) => (
          <span key={i} data-done={i <= scene ? "true" : "false"} />
        ))}
      </div>
      <div className="fa-scene" key={scene}>
        <Scene />
        <p>{STORY_SCENES[scene]}</p>
      </div>
      <button type="button" className="fa-btn fa-btn-primary" onClick={next} data-testid="story-next">
        आगे ▶
      </button>
    </div>
  );
}
