"use client";

import { WelcomeArt } from "../art/WelcomeArt";
import { MicGlyph } from "../components/MicDock";

/**
 * Screen 1. The tap on "शुरू करें", or on the big red mic (a farmer taps what looks tappable), only
 * unlocks sound; it never asks for the microphone (docs/03 "First visit", step 2). Inside an in-app
 * browser on Android, one big button reopens the page in Chrome.
 */
export function Welcome(props: { onStart: () => void; chromeUrl: string | null }) {
  return (
    <div className="fa-screen fa-welcome">
      <header className="fa-welcome-head">
        <h1 className="fa-welcome-name">बोलकर बेचें</h1>
        <p className="fa-welcome-line">सब्ज़ी का आज का मंडी भाव, बोलकर पूछिए.</p>
      </header>
      <div className="fa-band">
        <WelcomeArt className="fa-band-art" />
      </div>
      <div className="fa-welcome-mic">
        <button type="button" className="fa-mic" onClick={props.onStart} aria-label="शुरू करें" data-testid="start-mic">
          <MicGlyph />
        </button>
      </div>
      <div className="fa-welcome-actions">
        {props.chromeUrl && (
          <a className="fa-btn fa-btn-neel fa-btn-tall" href={props.chromeUrl} data-testid="open-in-chrome">
            Chrome में खोलिए
          </a>
        )}
        <button
          type="button"
          className={props.chromeUrl ? "fa-btn fa-btn-tall" : "fa-btn fa-btn-neel fa-btn-tall"}
          onClick={props.onStart}
          data-testid="start"
        >
          शुरू करें
        </button>
      </div>
    </div>
  );
}
