"use client";

import { useEffect, useRef, useState } from "react";
import { FIXED_AUDIO } from "@/ui/content/fixedAudio.generated";
import { PHRASES, type PhraseId } from "@/ui/content/phrases";
import { cropPhoto } from "@/ui/content/credits";
import { buzz } from "../audio/earcons";
import { playAudio, stopAudio, unlockAudio } from "../audio/useAudioQueue";
import { CallControls, SideControl } from "../call/CallControls";
import { CallHead } from "../call/CallHead";
import { BackGlyph, NoSignalGlyph, ReplayGlyph, TickGlyph } from "../call/glyphs";
import { Said } from "../call/Said";
import { WidePane } from "../layout/WidePane";

/**
 * Registration on the website (D48 c, docs/07 B3 task 6, walkthrough B-5): one action per screen,
 * no typing of words. The notice and the tick first (docs/03 screen 9: the box starts unticked),
 * then the number on a digit keypad read back in pairs, the village and the crops by taps. The
 * number is confirmed by the agent calling it; the page waits for that call and then has the
 * farmer's cookie. Each step's card is also spoken once the farmer has tapped (browsers need a tap
 * before sound).
 */

export type RegisterChoices = {
  villages: { id: number; nameHi: string }[];
  crops: { id: number; slug: string; nameHi: string }[];
};

type Step = "agree" | "phone" | "village" | "crops" | "calling" | "done" | "failed";

const STEP_PHRASE: Record<Step, PhraseId> = {
  agree: "regAgree",
  phone: "regPhone",
  village: "regVillage",
  crops: "regCrops",
  calling: "regCalling",
  done: "regConfirmed",
  failed: "regFailed",
};

const STATUS: Record<Step, string> = {
  agree: "सुनिए",
  phone: "नंबर",
  village: "गाँव",
  crops: "फ़सलें",
  calling: "कॉल कर रही है",
  done: "हो गया",
  failed: "कॉल नहीं हुई",
};

const BACK: Partial<Record<Step, Step>> = { phone: "agree", village: "phone", crops: "village", failed: "crops" };
const MOBILE = /^[6-9]\d{9}$/;
const POLL_MS = 2_000;

/** "98 76 54 32 10": digits read back in pairs (docs/03 screen 9). */
const inPairs = (digits: string) => digits.replace(/(\d{2})(?=\d)/g, "$1 ");

type ApiError = { error?: { code?: string; messageHi?: string; fields?: string[] } };

export function RegisterFlow({ choices }: { choices: RegisterChoices }) {
  const [step, setStep] = useState<Step>("agree");
  const [agreed, setAgreed] = useState(false);
  const [digits, setDigits] = useState("");
  const [villageId, setVillageId] = useState<number | null>(null);
  const [cropIds, setCropIds] = useState<number[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const regId = useRef<string | null>(null);
  /** When the server stops waiting for the call; the page stops a little after. */
  const waitUntil = useRef(0);
  const soundOn = useRef(false);
  const tickBox = useRef<HTMLInputElement>(null);

  // A tick made before the page finished loading (a slow phone) is kept, not undone.
  useEffect(() => {
    if (tickBox.current?.checked) setAgreed(true);
  }, []);

  const say = (s: Step) => {
    const url = FIXED_AUDIO.phrases[STEP_PHRASE[s]]?.url;
    if (soundOn.current && url) void playAudio(url);
  };
  /** The first tap unlocks sound; from then on each step's card is also spoken. */
  const tapped = () => {
    buzz();
    if (!soundOn.current) {
      unlockAudio();
      soundOn.current = true;
    }
  };
  const go = (s: Step) => {
    stopAudio();
    setMessage(null);
    setStep(s);
    say(s);
  };

  // While the agent calls: ask the server every two seconds whether the farmer said yes.
  useEffect(() => {
    if (step !== "calling" || !regId.current) return;
    const id = regId.current;
    let stopped = false;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/v1/farmers/register/${id}`, { cache: "no-store" }).catch(() => null);
      const data = (await res?.json().catch(() => null)) as { status?: string } | null;
      if (stopped) return;
      // A network blip is retried; a refused or forgotten registration, or one past its time, has failed.
      const gone = res !== null && (res.status === 404 || res.status === 400);
      const late = Date.now() > waitUntil.current;
      if (!gone && !late && (!data?.status || data.status === "calling")) return;
      clearInterval(timer);
      go(data?.status === "confirmed" ? "done" : "failed");
    }, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
    // `go` only sets state and plays the step's phrase.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  async function send() {
    if (busy || villageId === null || cropIds.length === 0) return;
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/v1/farmers/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ phone: digits, villageId, cropIds, agreed }),
    }).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as ({ id?: string; expiresAt?: string } & ApiError) | null;
    if (res?.status === 202 && data?.id) {
      regId.current = data.id;
      waitUntil.current = (data.expiresAt ? Date.parse(data.expiresAt) : Date.now() + 300_000) + 30_000;
      go("calling");
      return;
    }
    const fields = data?.error?.fields ?? [];
    if (fields.includes("phone") || data?.error?.code === "OTHER_ROLE") {
      setStep("phone");
      setMessage(data?.error?.code === "OTHER_ROLE" ? "यह नंबर ख़रीदार या डिलीवरी साथी के नाम से दर्ज है। दूसरा नंबर दबाइए।" : "यह नंबर ठीक नहीं लगा। फिर से दबाइए।");
      return;
    }
    setMessage(data?.error?.messageHi ?? PHRASES.networkError);
  }

  const back = BACK[step];
  const headButton =
    back || step === "agree" ? (
      back ? (
        <button type="button" className="fa-headbtn" onClick={() => go(back)} aria-label="पिछला कदम">
          <BackGlyph />
          वापस
        </button>
      ) : (
        <a className="fa-headbtn" href="/app" aria-label="वापस भाव पर">
          <BackGlyph />
          वापस
        </a>
      )
    ) : null;

  const card = (
    <Said who="agent" live={step === "calling" || step === "done" || step === "failed"} className={step === "calling" ? "fa-said-live" : undefined}>
      {PHRASES[STEP_PHRASE[step]]}
    </Said>
  );
  const messageCard = message ? (
    <Said who="agent" glyph={<NoSignalGlyph />} live testId="message">
      {message}
    </Said>
  ) : null;
  const replay = <SideControl icon={<ReplayGlyph />} word="फिर सुनें" onPress={() => { tapped(); say(step); }} />;

  let middle: React.ReactNode = null;
  let action: React.ReactNode = null;

  switch (step) {
    case "agree":
      middle = (
        <label className="fa-tick">
          <input ref={tickBox} type="checkbox" checked={agreed} onChange={(e) => { tapped(); setAgreed(e.target.checked); }} />
          <span className="fa-tick-box" aria-hidden="true">
            <TickGlyph />
          </span>
          <span className="fa-tick-word">ठीक है, मेरा नंबर रखिए</span>
        </label>
      );
      action = (
        <button type="button" className="fa-btn fa-btn-main" aria-disabled={!agreed} onClick={() => { if (agreed) { tapped(); go("phone"); } }}>
          आगे
        </button>
      );
      break;
    case "phone":
      middle = (
        <div className="fa-reg-phone">
          <output className="fa-digits" aria-live="polite" aria-label="आपका नंबर">
            {digits ? inPairs(digits) : <span className="fa-digits-empty">— — — — —</span>}
          </output>
          <div className="fa-keypad" role="group" aria-label="नंबर">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button key={d} type="button" className="fa-key" onClick={() => { tapped(); setDigits((v) => (v.length < 10 ? v + d : v)); }}>
                {d}
              </button>
            ))}
            <button type="button" className="fa-key fa-key-word" onClick={() => { tapped(); setDigits((v) => v.slice(0, -1)); }} aria-label="आख़िरी अंक मिटाइए">
              मिटाएँ
            </button>
            <button type="button" className="fa-key" onClick={() => { tapped(); setDigits((v) => (v.length < 10 ? `${v}0` : v)); }}>
              0
            </button>
          </div>
        </div>
      );
      action = (
        <button type="button" className="fa-btn fa-btn-main" aria-disabled={!MOBILE.test(digits)} onClick={() => { if (MOBILE.test(digits)) { tapped(); go("village"); } }}>
          आगे
        </button>
      );
      break;
    case "village":
      middle = (
        <div className="fa-places" role="radiogroup" aria-label="गाँव">
          {choices.villages.map((v) => (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={villageId === v.id}
              className="fa-place"
              onClick={() => {
                tapped();
                setVillageId(v.id);
                go("crops");
              }}
            >
              {v.nameHi}
            </button>
          ))}
        </div>
      );
      break;
    case "crops":
      middle = (
        <div className="fa-crops">
          <div className="fa-chips" role="group" aria-label="फ़सलें">
            {choices.crops.map((c) => {
              const photo = cropPhoto(c.slug);
              const on = cropIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className="fa-chip"
                  aria-pressed={on}
                  onClick={() => {
                    tapped();
                    setCropIds((ids) => (on ? ids.filter((x) => x !== c.id) : [...ids, c.id]));
                  }}
                >
                  <span className="fa-chip-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {photo ? <img src={photo} alt="" width={96} height={96} decoding="async" /> : null}
                  </span>
                  {on ? (
                    <span className="fa-chip-tick" aria-hidden="true">
                      <TickGlyph />
                    </span>
                  ) : null}
                  <span className="fa-chip-name">{c.nameHi}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
      action = (
        <button type="button" className="fa-btn fa-btn-main" aria-disabled={cropIds.length === 0 || busy} aria-busy={busy} onClick={() => { tapped(); void send(); }}>
          कॉल कीजिए
        </button>
      );
      break;
    case "calling":
      middle = <p className="fa-reg-number">{inPairs(digits)}</p>;
      break;
    case "done":
      action = (
        <a className="fa-btn fa-btn-main" href="/app">
          भाव सुनें
        </a>
      );
      break;
    case "failed":
      action = (
        <button type="button" className="fa-btn fa-btn-main" aria-busy={busy} onClick={() => { tapped(); void send(); }}>
          फिर से
        </button>
      );
      break;
  }

  return (
    <div className="farmer" lang="hi" data-view={`register-${step}`}>
      <WidePane status={STATUS[step]} />
      <main className="fa-frame" key={step}>
        <div className="fa-screen fa-call fa-reg" data-step={step}>
          <CallHead status={STATUS[step]} right={headButton} />
          <div className="fa-feed">
            {card}
            {messageCard}
          </div>
          {middle}
          {action ? <div className="fa-actions">{action}</div> : <CallControls left={replay} />}
        </div>
      </main>
    </div>
  );
}
