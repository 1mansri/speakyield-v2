"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { CropTile as Crop } from "@/core/ports/cropCatalog";
import type { NoPriceCard, PriceCard, TurnResponse } from "@/core/replies/turnResponse";
import { FIXED_AUDIO } from "@/ui/content/fixedAudio.generated";
import { PHRASES, type PhraseId } from "@/ui/content/phrases";
import { unlockAudioContext } from "./audio/audioContext";
import { buzz, playEarcon } from "./audio/earcons";
import { playAudio, prefetchAudio, stopAudio, unlockAudio, useAudioQueue } from "./audio/useAudioQueue";
import { micPermission, recordingMime, useRecorder, type ListenTimings } from "./audio/useRecorder";
import { CropTile } from "./components/CropTile";
import { MicDock, type MicState } from "./components/MicDock";
import { ReplayGlyph } from "./components/ReplayGlyph";
import { PriceAnswer } from "./components/PriceAnswer";
import { chromeIntentUrl, isAndroid, isInAppBrowser } from "./inAppBrowser";
import { readMemory, remember, type DeviceMemory } from "./memory";
import { MicExplainer } from "./screens/MicExplainer";
import { Welcome } from "./screens/Welcome";
import { askPrice, ensureSession, sendVoice, type TurnOutcome } from "./turnClient";
import { ArtDefs } from "./art/parts";
import { StateArt, type StateMood } from "./art/StateArt";
import { WelcomeArt } from "./art/WelcomeArt";
import { WidePane } from "./layout/WidePane";

const loadStory = () => import("./screens/Story");
const Story = lazy(loadStory);

/** docs/05 §1: patient listening until the first successful voice turn on this phone. */
const NEW_USER: ListenTimings = { endSilenceMs: 2_000, startWaitMs: 8_000, maxMs: 15_000 };
const RETURNING: ListenTimings = { endSilenceMs: 1_200, startWaitMs: 5_000, maxMs: 15_000 };
/** Shown while the browser's own microphone prompt is open (it can stay open indefinitely). */
const PRESS_ALLOW = "फ़ोन पर 'Allow' या 'अनुमति दें' दबाइए";
/** After the app asks a question, the mic opens by itself and waits up to 8 s (docs/03). */
const AFTER_QUESTION: ListenTimings = { endSilenceMs: 1_500, startWaitMs: 8_000, maxMs: 15_000 };

const HOME_TILES = 4;
const EXAMPLE = "जैसे: आज परवल का भाव क्या है?";

type View =
  | { name: "welcome" }
  | { name: "story" }
  | { name: "home" }
  | { name: "answer"; card: PriceCard | NoPriceCard; nextActions: TurnResponse["nextActions"] }
  | { name: "choose"; titleHi: string; missed?: boolean }
  | { name: "explainer" };

type TapOnly = null | "denied" | "unavailable" | "voice_down" | "off";

const TAP_ONLY_PHRASE: Record<Exclude<TapOnly, null>, PhraseId> = {
  denied: "micBlocked",
  unavailable: "micBlocked",
  voice_down: "voiceDown",
  off: "voiceDown",
};

function phraseUrl(id: PhraseId): string | null {
  return FIXED_AUDIO.phrases[id]?.url ?? null;
}

export function FarmerApp({ crops, voiceAvailable }: { crops: Crop[]; voiceAvailable: boolean }) {
  const [view, setView] = useState<View>({ name: "welcome" });
  const [tapOnly, setTapOnly] = useState<TapOnly>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [micHint, setMicHint] = useState<string | null>(null);
  const [working, setWorking] = useState<false | "tap" | "voice">(false);
  const [pulseTiles, setPulseTiles] = useState(false);
  const [pulseMic, setPulseMic] = useState(false);
  const [chromeUrl, setChromeUrl] = useState<string | null>(null);
  const memory = useRef<DeviceMemory | null>(null);
  const lastAudio = useRef<string | null>(null);
  /** The crop of an answer that came back without audio: "दोबारा सुनिए" asks it again (docs/05 §6). */
  const retryCrop = useRef<string | null>(null);
  const { speaking } = useAudioQueue();
  const rec = useRecorder();

  const mem = () => (memory.current ??= readMemory());

  useEffect(() => {
    const ua = navigator.userAgent;
    if (isAndroid(ua) && isInAppBrowser(ua)) setChromeUrl(chromeIntentUrl(window.location));
    // The story is fetched while the welcome screen shows (docs/03), on first visits only.
    if (!readMemory().storySeen) {
      void loadStory();
      if (FIXED_AUDIO.story) prefetchAudio(FIXED_AUDIO.story.url);
    }
  }, []);

  /** Plays a clip and remembers it for "दोबारा सुनिए". */
  const say = useCallback(async (url: string | null) => {
    if (!url) return "error" as const;
    lastAudio.current = url;
    return playAudio(url);
  }, []);

  const sayPhrase = useCallback((id: PhraseId) => say(phraseUrl(id)), [say]);

  const goTapOnly = useCallback(
    (reason: Exclude<TapOnly, null>, speak = true) => {
      setTapOnly(reason);
      setView({ name: "home" });
      setMessage(PHRASES[TAP_ONLY_PHRASE[reason]]);
      if (speak) void sayPhrase(TAP_ONLY_PHRASE[reason]);
    },
    [sayPhrase],
  );

  const showError = useCallback(
    (messageHi: string) => {
      setMessage(messageHi);
      void sayPhrase("networkError");
    },
    [sayPhrase],
  );

  const listenRef = useRef<(timings: ListenTimings) => Promise<void>>(async () => undefined);

  /** A turn's answer: show it at once, then play it; the first-visit steps hang off its end. */
  const answer = useCallback(
    async (response: TurnResponse, via: "tap" | "voice") => {
      setMessage(null);
      setMicHint(null);
      const card = response.card;
      if (card.kind === "choose_crop") {
        const missed = card.reason === "not_understood" || card.reason === "not_understood_again";
        setView({ name: "choose", titleHi: card.titleHi, missed });
      }
      else setView({ name: "answer", card, nextActions: response.nextActions });

      const firstPrice = card.kind !== "choose_crop" && !mem().firstPriceHeard;
      if (card.kind !== "choose_crop") memory.current = remember({ firstPriceHeard: true });
      if (via === "voice" && card.kind !== "choose_crop") memory.current = remember({ firstVoiceDone: true });

      retryCrop.current = !response.speech.audioUrl && card.kind !== "choose_crop" ? card.crop.slug : null;
      const outcome = await say(response.speech.audioUrl);
      if (outcome === "stopped") return;

      const voiceOn = tapOnly === null && voiceAvailable && recordingMime() !== null;
      if (firstPrice && voiceOn && !mem().firstVoiceDone) {
        // First visit, step 5: the guided voice turn, after trust is earned.
        setMicHint(PHRASES.tryVoice);
        setPulseMic(true);
        void sayPhrase("tryVoice");
        return;
      }
      if (card.kind === "choose_crop" && card.reason === "need_crop" && voiceOn && (await micPermission()) === "granted") {
        void listenRef.current(AFTER_QUESTION);
      }
    },
    [say, sayPhrase, tapOnly, voiceAvailable],
  );

  const handle = useCallback(
    async (result: TurnOutcome, via: "tap" | "voice") => {
      if (result.ok) return answer(result.response, via);
      if (result.error.code === "STT_UNAVAILABLE") return goTapOnly("voice_down");
      showError(result.error.messageHi);
    },
    [answer, goTapOnly, showError],
  );

  const pickCrop = useCallback(
    async (slug: string) => {
      if (working || rec.listening) return;
      buzz();
      stopAudio();
      setPulseTiles(false);
      // "भाव देख रहे हैं…" lasts only while the server works; once the answer is here the mic shows
      // "सुनिए…" while it plays, and "बोलिए" when it ends or fails.
      setWorking("tap");
      let result: TurnOutcome;
      try {
        result = await askPrice(slug);
      } finally {
        setWorking(false);
      }
      await handle(result, "tap");
    },
    [handle, rec.listening, working],
  );

  const listen = useCallback(
    async (timings: ListenTimings, askingPermission = false) => {
      stopAudio();
      setPulseMic(false);
      setMicHint(askingPermission ? PRESS_ALLOW : null);
      setMessage(null);
      playEarcon("listening");
      const outcome = await rec.record(timings);
      setMicHint(null);
      if (outcome.kind === "clip") {
        memory.current = remember({ micGranted: true });
        playEarcon("heard");
        setWorking("voice");
        let result: TurnOutcome;
        try {
          result = await sendVoice(outcome.clip);
        } finally {
          setWorking(false);
        }
        await handle(result, "voice");
      } else if (outcome.kind === "no_speech") {
        memory.current = remember({ micGranted: true });
        playEarcon("miss");
        setMessage(PHRASES.noSpeech);
        void sayPhrase("noSpeech");
      } else if (outcome.kind === "denied" || outcome.kind === "unavailable") {
        goTapOnly(outcome.kind);
      }
    },
    [goTapOnly, handle, rec, sayPhrase],
  );
  listenRef.current = listen;

  const tapMic = useCallback(async () => {
    if (rec.listening) return rec.finish();
    if (working) return;
    buzz();
    stopAudio();
    const permission = await micPermission();
    if (permission === "denied") return goTapOnly("denied");
    if (permission === "granted" || (permission === "unknown" && mem().micGranted)) {
      return listen(mem().firstVoiceDone ? RETURNING : NEW_USER);
    }
    // First mic tap, or the browser has taken the permission back: our explainer first.
    setView({ name: "explainer" });
    void sayPhrase("micExplainer");
  }, [goTapOnly, listen, rec, sayPhrase, working]);

  const start = useCallback(() => {
    unlockAudio();
    unlockAudioContext();
    buzz();
    void ensureSession();
    const m = mem();
    const voiceOn = voiceAvailable && recordingMime() !== null;
    if (!voiceOn) setTapOnly(voiceAvailable ? "unavailable" : "off");
    // A browser that already blocks the microphone: tap-only from the start (screen 12), quietly.
    else
      void micPermission().then((p) => {
        if (p === "denied") {
          setTapOnly("denied");
          setMessage(PHRASES.micBlocked);
        }
      });
    if (!m.storySeen) return setView({ name: "story" });
    setView({ name: "home" });
    if (!voiceOn) {
      setMessage(PHRASES[TAP_ONLY_PHRASE[voiceAvailable ? "unavailable" : "off"]]);
      void sayPhrase(TAP_ONLY_PHRASE[voiceAvailable ? "unavailable" : "off"]);
    } else void sayPhrase("greeting");
  }, [sayPhrase, voiceAvailable]);

  const storyDone = useCallback(() => {
    memory.current = remember({ storySeen: true });
    setView({ name: "home" });
    if (!mem().firstPriceHeard) {
      // First visit, step 4: a price by one tap, before anything is asked.
      setMessage(PHRASES.tapAPhoto);
      setPulseTiles(true);
      void sayPhrase("tapAPhoto");
    } else void sayPhrase("greeting");
  }, [sayPhrase]);

  const replay = () => {
    buzz();
    if (view.name === "answer" && retryCrop.current) return void pickCrop(retryCrop.current);
    if (lastAudio.current) void playAudio(lastAudio.current);
  };

  const help = () => {
    buzz();
    setMessage(PHRASES.help);
    void sayPhrase("help");
  };

  const home = () => {
    buzz();
    stopAudio();
    setMessage(tapOnly ? PHRASES[TAP_ONLY_PHRASE[tapOnly]] : null);
    setMicHint(null);
    setView({ name: "home" });
  };

  const micState: MicState = rec.listening ? "listening" : working ? "working" : speaking ? "speaking" : "idle";
  const voiceOn = tapOnly === null;
  const busy = working !== false || rec.listening;

  const header = (withBack: boolean) => (
    <header className="fa-header">
      {withBack ? (
        <button type="button" className="fa-btn fa-btn-line fa-btn-back" onClick={home} aria-label="वापस शुरू में">
          <BackGlyph />
          वापस
        </button>
      ) : (
        <span className="fa-wordmark">बोलकर बेचें</span>
      )}
      <button
        type="button"
        className="fa-btn fa-btn-line"
        onClick={() => {
          buzz();
          stopAudio();
          setView({ name: "story" });
        }}
      >
        ▶ कैसे चलता है
      </button>
    </header>
  );

  const mic = (sides?: { before?: React.ReactNode; after?: React.ReactNode }) =>
    voiceOn && (
      <MicDock
        state={micState}
        level={rec.level}
        pulse={pulseMic}
        hint={rec.listening ? EXAMPLE : micState === "idle" ? micHint : null}
        workingLabel={working === "tap" ? "भाव देख रहे हैं…" : "सुन लिया…"}
        onTap={() => void tapMic()}
        onCancel={rec.cancel}
        before={sides?.before}
        after={sides?.after}
      />
    );

  const tiles = (list: Crop[], pulse = false) => (
    <div className="fa-tiles" data-count={list.length} data-pulse={pulse ? "true" : "false"}>
      {list.map((c) => (
        <CropTile key={c.slug} slug={c.slug} nameHi={c.nameHi} onPick={(s) => void pickCrop(s)} disabled={busy} />
      ))}
    </div>
  );

  const mood = message ? moodOf(message) : null;
  const band = message && (
    <p className="fa-message" role="status" data-testid="message" data-mood={mood ?? "none"}>
      {mood && <StateArt mood={mood} className="fa-message-art" />}
      <span>{message}</span>
    </p>
  );

  const replayButton = (
    <button type="button" className="fa-btn fa-btn-line fa-btn-stack" onClick={replay}>
      <ReplayGlyph />
      दोबारा सुनिए
    </button>
  );

  const bottomBar = (
    <nav className="fa-bar" aria-label="और">
      <button type="button" className="fa-btn fa-btn-line" onClick={replay}>
        <ReplayGlyph />
        दोबारा सुनिए
      </button>
      <button type="button" className="fa-btn fa-btn-line" onClick={help}>
        मदद
      </button>
    </nav>
  );

  let body: React.ReactNode;
  switch (view.name) {
    case "welcome":
      body = <Welcome onStart={start} chromeUrl={chromeUrl} />;
      break;
    case "story":
      body = (
        <Suspense fallback={<div className="fa-screen" />}>
          <Story onDone={storyDone} />
        </Suspense>
      );
      break;
    case "explainer":
      body = (
        <MicExplainer
          onOk={() => {
            buzz();
            setView({ name: "home" });
            void listen(NEW_USER, true);
          }}
          onBack={() => goTapOnly("denied", false)}
        />
      );
      break;
    case "answer": {
      const actions = view.nextActions.map((a) => (
        <button
          key={a.action}
          type="button"
          className="fa-btn fa-btn-line fa-btn-stack"
          onClick={() => {
            buzz();
            stopAudio();
            if (a.action === "choose_crop") setView(voiceOn ? { name: "choose", titleHi: "फ़सल चुनिए:" } : { name: "home" });
          }}
        >
          <MoreGlyph />
          {a.label}
        </button>
      ));
      body = (
        <div className="fa-screen fa-answer-screen">
          {header(true)}
          <PriceAnswer card={view.card} />
          {band}
          <div className="fa-band fa-answer-band" aria-hidden="true">
            <WelcomeArt className="fa-band-art" />
          </div>
          <div className="fa-spacer" />
          {voiceOn ? (
            mic({ before: replayButton, after: <div className="fa-micside-col">{actions}</div> })
          ) : (
            <div className="fa-actions">
              {replayButton}
              {actions}
            </div>
          )}
        </div>
      );
      break;
    }
    case "choose":
      body = (
        <div className="fa-screen fa-choose">
          {header(true)}
          <div className="fa-title-row">
            {view.missed && <StateArt mood="puzzled" className="fa-title-art" />}
            <h2 className="fa-title">{view.titleHi}</h2>
          </div>
          {tiles(crops)}
          {band}
          <div className="fa-spacer" />
          {mic()}
        </div>
      );
      break;
    case "home":
      body = voiceOn ? (
        <div className="fa-screen fa-home">
          {header(false)}
          {band}
          <div className="fa-spacer" />
          <p className="fa-prompt">फ़सल का भाव पूछिए</p>
          {mic()}
          {tiles(crops.slice(0, HOME_TILES), pulseTiles)}
          <div className="fa-spacer" />
          {bottomBar}
        </div>
      ) : (
        // Screen 12: tap-only, the same cards with every crop.
        <div className="fa-screen fa-home fa-taponly" data-testid="tap-only">
          {header(false)}
          {band}
          <h2 className="fa-title">फ़सल की फ़ोटो दबाइए:</h2>
          {tiles(crops, pulseTiles)}
          {working && <p className="fa-prompt fa-sample">भाव देख रहे हैं…</p>}
          <div className="fa-spacer" />
          {bottomBar}
        </div>
      );
      break;
  }

  return (
    <div className="farmer" lang="hi" data-view={view.name}>
      <ArtDefs />
      <WidePane view={view.name} />
      <main className="fa-frame" key={view.name}>
        {body}
      </main>
    </div>
  );
}

/** Which drawing goes with a message: a miss, photos only, or no network (docs/03 error states). */
function moodOf(text: string): StateMood | null {
  if (text === PHRASES.noSpeech) return "puzzled";
  if (text === PHRASES.micBlocked || text === PHRASES.voiceDown) return "nomic";
  if (text === PHRASES.tapAPhoto || text === PHRASES.help || text === PHRASES.greeting) return null;
  // Everything else is a failed turn: the server could not be reached or could not answer.
  return "nosignal";
}

function BackGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

/** "दूसरी फ़सल": three crop leaves, drawn (no emoji). */
function MoreGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="fa-glyph" aria-hidden="true">
      <path d="M12 21V9M12 13C8 13 5 10 5 6c4 0 7 3 7 7zM12 11c4 0 7-3 7-7-4 0-7 3-7 7z" />
    </svg>
  );
}
