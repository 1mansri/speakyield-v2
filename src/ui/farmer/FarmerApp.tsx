"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CropTile as Crop } from "@/core/ports/cropCatalog";
import type { NoPriceCard, PriceCard, TurnResponse } from "@/core/replies/turnResponse";
import { FIXED_AUDIO } from "@/ui/content/fixedAudio.generated";
import { PHRASES, type PhraseId } from "@/ui/content/phrases";
import { unlockAudioContext } from "./audio/audioContext";
import { buzz, playEarcon } from "./audio/earcons";
import { playAudio, prefetchAudio, stopAudio, unlockAudio, useAudioQueue } from "./audio/useAudioQueue";
import { micPermission, recordingMime, useRecorder, type ListenTimings } from "./audio/useRecorder";
import { CallControls, SideControl } from "./call/CallControls";
import { CallHead } from "./call/CallHead";
import { AskAgainGlyph, BackGlyph, CloseGlyph, CropsGlyph, NoMicGlyph, NoSignalGlyph, PlayGlyph, ReplayGlyph } from "./call/glyphs";
import { Said } from "./call/Said";
import { CropTile } from "./components/CropTile";
import { MicDock, type MicState } from "./components/MicDock";
import { OfferSaid } from "./components/OfferSaid";
import { PriceAnswer } from "./components/PriceAnswer";
import { chromeIntentUrl, isAndroid, isInAppBrowser } from "./inAppBrowser";
import { WidePane } from "./layout/WidePane";
import { readMemory, remember, type DeviceMemory } from "./memory";
import { MicExplainer } from "./screens/MicExplainer";
import { Welcome } from "./screens/Welcome";
import { askPrice, ensureSession, sendVoice, type TurnOutcome } from "./turnClient";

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
/** While listening: the example question, and how to end (docs/13; a card, never a button). */
const EXAMPLE = "ऐसे पूछिए: आज परवल का भाव क्या है? फिर रुक जाइए।";
/** Each next step the server offers, as an icon and one short word (docs/13 "Button words"). */
const ACTION_WORD: Record<string, string> = { choose_crop: "फ़सलें" };

type View =
  | { name: "welcome" }
  | { name: "story" }
  | { name: "home" }
  | { name: "answer"; card: PriceCard | NoPriceCard; nextActions: TurnResponse["nextActions"]; asked: string }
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
  // Inside an Android in-app browser, the link that reopens this page in Chrome; none on the server.
  const chromeUrl = useSyncExternalStore(noSubscribe, inAppChromeUrl, () => null);
  /** The farmer's question while the agent works on it: "फूलगोभी का भाव?" after a tap, "…" after speech. */
  const [asking, setAsking] = useState<string | null>(null);
  const memory = useRef<DeviceMemory | null>(null);
  const lastAudio = useRef<string | null>(null);
  /** The crop of an answer that came back without audio: "दोबारा सुनिए" asks it again (docs/05 §6). */
  const retryCrop = useRef<string | null>(null);
  const { speaking } = useAudioQueue();
  const rec = useRecorder();

  const mem = () => (memory.current ??= readMemory());

  useEffect(() => {
    // The story is fetched while the welcome screen shows (docs/03), on first visits only.
    if (!readMemory().storySeen) {
      void loadStory();
      if (FIXED_AUDIO.story) prefetchAudio(FIXED_AUDIO.story.url);
    }
  }, []);

  /** Plays a clip and remembers it for "फिर सुनें". */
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
      else {
        const asked = response.transcript?.trim() || `${card.crop.nameHi} का भाव?`;
        setView({ name: "answer", card, nextActions: response.nextActions, asked });
      }
      setAsking(null);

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
      setAsking(null);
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
      const crop = crops.find((c) => c.slug === slug);
      setAsking(crop ? `${crop.nameHi} का भाव?` : null);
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
    [crops, handle, rec.listening, working],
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
        setAsking("…");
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
  useEffect(() => {
    listenRef.current = listen;
  }, [listen]);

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

  // One status word for what the agent is doing (docs/03 "States", docs/13).
  const status = rec.listening
    ? "सुन रही है"
    : working === "tap"
      ? "भाव देख रही है…"
      : working === "voice"
        ? "सुन लिया…"
        : speaking
          ? "बोल रही है"
          : message === PHRASES.networkError
            ? "नेटवर्क नहीं मिल रहा"
            : "तैयार है";

  const openStory = () => {
    buzz();
    stopAudio();
    setView({ name: "story" });
  };

  const helpButton = (
    <button type="button" className="fa-headbtn" onClick={help}>
      मदद
    </button>
  );
  const backButton = (
    <button type="button" className="fa-headbtn" onClick={home} aria-label="वापस शुरू में">
      <BackGlyph />
      वापस
    </button>
  );

  const head = (right: React.ReactNode) => <CallHead status={status} listening={rec.listening} right={right} />;

  const replayControl = <SideControl icon={<ReplayGlyph />} word="फिर सुनें" onPress={replay} testId="replay" />;
  const storyControl = <SideControl icon={<PlayGlyph />} word="कैसे?" onPress={openStory} testId="how" />;
  const cancelControl = <SideControl icon={<CloseGlyph />} word="बंद" onPress={rec.cancel} testId="cancel" />;

  const mic = voiceOn ? <MicDock state={micState} level={rec.level} pulse={pulseMic} onTap={() => void tapMic()} /> : null;

  /** The bottom row; while listening, the right control cancels instead. */
  const controls = (right: React.ReactNode) => (
    <CallControls left={rec.listening ? null : replayControl} mid={mic} right={rec.listening ? cancelControl : right} />
  );

  const tiles = (list: Crop[], pulse = false) => (
    <div className="fa-chips" data-count={list.length} data-pulse={pulse ? "true" : "false"}>
      {list.map((c) => (
        <CropTile key={c.slug} slug={c.slug} nameHi={c.nameHi} onPick={(s) => void pickCrop(s)} disabled={busy} />
      ))}
    </div>
  );

  const mood = message ? moodOf(message) : null;
  const messageCard = message && (
    <Said who="agent" glyph={mood ? MOOD_GLYPH[mood] : undefined} testId="message" live>
      {message}
    </Said>
  );
  const hintCard = micHint && micState === "idle" && <Said who="agent">{micHint}</Said>;
  const askingCard = asking && (
    <Said who="you" className="fa-said-asking">
      {asking}
    </Said>
  );

  /** While listening, every screen shows the same two cards: the farmer speaking, and how to ask. */
  const listeningFeed = (
    <div className="fa-feed fa-feed-listening">
      <Said who="you" className="fa-said-live">
        आप बोल रहे हैं…
      </Said>
      <Said who="hint">{EXAMPLE}</Said>
    </div>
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
      const offersCrops = view.nextActions.some((a) => a.action === "choose_crop");
      const cropsControl = offersCrops ? (
        <SideControl
          icon={<CropsGlyph />}
          word={ACTION_WORD.choose_crop ?? "फ़सलें"}
          testId="other-crop"
          onPress={() => {
            buzz();
            stopAudio();
            setView(voiceOn ? { name: "choose", titleHi: "फ़सल चुनिए:" } : { name: "home" });
          }}
        />
      ) : null;
      body = (
        <div className="fa-screen fa-call fa-answer-screen">
          {head(backButton)}
          {rec.listening ? (
            listeningFeed
          ) : (
            <div className="fa-feed">
              {/* A buyer's offer takes the place of "you asked": the freshest price, and the screen stays one screen. */}
              {messageCard ||
                hintCard ||
                askingCard ||
                (view.card.offer ? (
                  <OfferSaid offer={view.card.offer} />
                ) : (
                  <Said who="you" className="fa-said-asked">
                    {view.asked}
                  </Said>
                ))}
              <PriceAnswer card={view.card} speaking={speaking} />
            </div>
          )}
          {voiceOn ? controls(cropsControl) : <CallControls left={replayControl} right={cropsControl} />}
        </div>
      );
      break;
    }
    case "choose":
      body = (
        <div className="fa-screen fa-call fa-choose">
          {head(backButton)}
          {rec.listening ? (
            listeningFeed
          ) : (
            <div className="fa-feed">
              <Said who="agent" glyph={view.missed ? <AskAgainGlyph /> : undefined}>
                {view.titleHi}
              </Said>
              {messageCard || askingCard}
            </div>
          )}
          {!rec.listening && <div className="fa-crops">{tiles(crops)}</div>}
          {controls(storyControl)}
        </div>
      );
      break;
    case "home":
      body = voiceOn ? (
        <div className="fa-screen fa-call fa-home">
          {head(helpButton)}
          {rec.listening ? (
            listeningFeed
          ) : (
            <div className="fa-feed">
              {messageCard || hintCard || <Said who="agent">{PHRASES.greeting}</Said>}
              {askingCard}
            </div>
          )}
          {!rec.listening && (
            <div className="fa-crops">
              {/* Under the greeting only: a message or hint above already says what to do. */}
              {!message && !(micHint && micState === "idle") && <p className="fa-lead">या फ़सल की फ़ोटो दबाइए:</p>}
              {tiles(crops.slice(0, HOME_TILES), pulseTiles)}
            </div>
          )}
          {controls(storyControl)}
        </div>
      ) : (
        // Screen 12: tap-only, every crop as a chip.
        <div className="fa-screen fa-call fa-home fa-taponly" data-testid="tap-only">
          {head(helpButton)}
          <div className="fa-feed">
            {messageCard || <Said who="agent">फ़सल की फ़ोटो दबाइए, भाव सुनाई देगा।</Said>}
            {askingCard}
          </div>
          <div className="fa-crops">{tiles(crops, pulseTiles)}</div>
          <CallControls left={replayControl} right={storyControl} />
        </div>
      );
      break;
  }

  return (
    <div className="farmer" lang="hi" data-view={view.name}>
      <WidePane status={view.name === "welcome" || view.name === "story" ? "बोल रही है" : status} />
      <main className="fa-frame" key={view.name}>
        {body}
      </main>
    </div>
  );
}

const noSubscribe = () => () => undefined;

function inAppChromeUrl(): string | null {
  const ua = navigator.userAgent;
  return isAndroid(ua) && isInAppBrowser(ua) ? chromeIntentUrl(window.location) : null;
}

type Mood = "puzzled" | "nomic" | "nosignal";

const MOOD_GLYPH: Record<Mood, React.ReactNode> = {
  puzzled: <AskAgainGlyph />,
  nomic: <NoMicGlyph />,
  nosignal: <NoSignalGlyph />,
};

/** Which mark goes with a message: a miss, photos only, or no network (docs/03 error states). */
function moodOf(text: string): Mood | null {
  if (text === PHRASES.noSpeech) return "puzzled";
  if (text === PHRASES.micBlocked || text === PHRASES.voiceDown) return "nomic";
  if (text === PHRASES.tapAPhoto || text === PHRASES.help || text === PHRASES.greeting) return null;
  // Everything else is a failed turn: the server could not be reached or could not answer.
  return "nosignal";
}
