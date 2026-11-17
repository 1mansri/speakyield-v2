import { STORY_ENVELOPE } from "./storyEnvelope.generated";

export type StoryCue = { a: number; b: number; who: "phone" | "farmer"; hi: string; en: string };
/** `segment`: the seconds of the story the mic plays, from the recording's own cue times. */
export type StoryAudio = { url: string; cues: StoryCue[]; envelope: boolean; segment: [number, number] };
export type VoiceState = "play" | "pause" | "end";

/**
 * The app's real story voice on the landing page (D44, D47): a tap on the mic plays the story's
 * scenes 2–3, where the farmer asks for a price, the agent answers and a buyer joins the call. Sound starts only on that tap. Gives the grain the
 * loudness of the recording at each moment, and the line being spoken for the subtitle.
 */
export interface Voice {
  readonly playing: boolean;
  time(): number;
  level(): number;
  line(): StoryCue | null;
  toggle(): void;
  stop(): void;
  onChange(listener: (state: VoiceState) => void): () => void;
}

export function createVoice(story: StoryAudio): Voice {
  const SEGMENT = story.segment;
  let audio: HTMLAudioElement | null = null;
  let playing = false;
  let watch = 0;
  const listeners = new Set<(s: VoiceState) => void>();
  const emit = (s: VoiceState) => listeners.forEach((l) => l(s));

  const stop = (state: VoiceState) => {
    audio?.pause();
    window.clearInterval(watch);
    if (!playing) return;
    playing = false;
    emit(state);
  };

  const play = () => {
    if (!audio) {
      audio = new Audio(story.url);
      audio.preload = "auto";
      audio.addEventListener("ended", () => stop("end"));
      audio.addEventListener("error", () => stop("end"));
    }
    try {
      audio.currentTime = SEGMENT[0];
    } catch {
      /* not seekable yet: plays from the start */
    }
    audio.play().catch(() => stop("end"));
    playing = true;
    window.clearInterval(watch);
    watch = window.setInterval(() => {
      if (audio && audio.currentTime >= SEGMENT[1]) stop("end");
    }, 100);
    emit("play");
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop("pause");
  });

  return {
    get playing() {
      return playing;
    },
    time: () => audio?.currentTime ?? 0,
    level() {
      if (!playing || !audio) return 0;
      if (!story.envelope) return 0.45;
      const v = STORY_ENVELOPE.values;
      const x = audio.currentTime * STORY_ENVELOPE.fps;
      const i = Math.floor(x);
      const a = v[i] ?? 0;
      const b = v[i + 1] ?? 0;
      return a + (b - a) * (x - i);
    },
    line() {
      if (!playing || !audio) return null;
      const t = audio.currentTime;
      return story.cues.find((c) => t >= c.a - 0.05 && t <= c.b + 0.25) ?? null;
    },
    toggle: () => (playing ? stop("pause") : play()),
    stop: () => stop("pause"),
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
