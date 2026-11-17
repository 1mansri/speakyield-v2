"use client";

import { AgentAvatar } from "../call/Avatar";

/**
 * Screen 1 (D47), like an incoming call: the agent's face with dotted maize rings, "बोलकर बेचें" in
 * grain, one line, and "शुरू करें". A tap on the button, or on the face (a farmer taps what looks
 * tappable), only unlocks sound; it never asks for the microphone (docs/03 "First visit", step 2).
 * Inside an in-app browser on Android, one big button reopens the page in Chrome.
 */
export function Welcome(props: { onStart: () => void; chromeUrl: string | null }) {
  return (
    <div className="fa-screen fa-welcome">
      <div className="fa-hem" aria-hidden="true" />
      <button type="button" className="fa-welcome-face" onClick={props.onStart} aria-label="शुरू करें" data-testid="start-mic">
        <AgentAvatar size="lg" rings />
      </button>
      <h1 className="fa-welcome-name">
        <span className="fa-grain">बोलकर बेचें</span>
      </h1>
      <p className="fa-welcome-line">AI एजेंट से बोलकर आज का मंडी भाव पूछिए।</p>
      <div className="fa-welcome-actions">
        {props.chromeUrl && (
          <a className="fa-btn fa-btn-main" href={props.chromeUrl} data-testid="open-in-chrome">
            Chrome में खोलिए
          </a>
        )}
        <button
          type="button"
          className={props.chromeUrl ? "fa-btn fa-btn-line" : "fa-btn fa-btn-main"}
          onClick={props.onStart}
          data-testid="start"
        >
          शुरू करें
        </button>
      </div>
    </div>
  );
}
