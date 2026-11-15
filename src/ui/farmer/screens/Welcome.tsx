"use client";

import { MicGlyph } from "../components/MicDock";

/**
 * Screen 1. The tap on "शुरू करें", or on the big red mic (a farmer taps what looks tappable), only
 * unlocks sound; it never asks for the microphone (docs/03 "First visit", step 2). Inside an in-app
 * browser on Android, one big button reopens the page in Chrome.
 */
export function Welcome(props: { onStart: () => void; chromeUrl: string | null }) {
  return (
    <div className="fa-screen fa-welcome fa-grid">
      <div>
        <h1 className="fa-welcome-name">
          बोलकर <i>बेचें</i>
        </h1>
        <p className="fa-welcome-line">सब्ज़ी का आज का मंडी भाव, बोलकर पूछिए.</p>
      </div>
      <div className="fa-micwrap fa-welcome-mark">
        <button type="button" className="fa-mic" onClick={props.onStart} aria-label="शुरू करें" data-testid="start-mic">
          <MicGlyph />
        </button>
      </div>
      <div className="fa-welcome-actions">
        {props.chromeUrl && (
          <a className="fa-btn fa-btn-primary" href={props.chromeUrl} data-testid="open-in-chrome">
            Chrome में खोलिए
          </a>
        )}
        <button
          type="button"
          className={props.chromeUrl ? "fa-btn" : "fa-btn fa-btn-primary"}
          style={props.chromeUrl ? { minHeight: 72, width: "100%", fontSize: 24 } : undefined}
          onClick={props.onStart}
          data-testid="start"
        >
          शुरू करें
        </button>
      </div>
    </div>
  );
}
