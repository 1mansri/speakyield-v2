"use client";

import { useEffect, useRef, type RefObject } from "react";
import { MicGlyph } from "../call/glyphs";

export type MicState = "idle" | "listening" | "working" | "speaking";

/**
 * The word under the mic: what the farmer does now, one or two short words (docs/13 "Button words").
 * What the agent is doing is said by the status in the call head; examples and help go in cards.
 */
const WORD: Record<MicState, string> = {
  idle: "बोलिए",
  listening: "हो गया",
  working: "रुकिए…",
  speaking: "सुनिए…",
};

/**
 * The signature interaction (docs/03 "Motion", D47): a 132 px chilli-red button in a white rim, and a
 * dotted maize ring that scales with the real input level on each animation frame (transform only,
 * written to the element, no re-render). While listening a tap ends the question. The mic is
 * disabled, visibly, while the app speaks or works; the ring keeps moving under reduced motion. On a
 * keyboard, Space or Enter presses the mic whenever no other control has focus (docs/03, desktop).
 */
export function MicDock(props: { state: MicState; level: RefObject<number>; pulse?: boolean; onTap: () => void }) {
  const ring = useRef<HTMLSpanElement>(null);
  const { state, level, onTap } = props;
  const disabled = state === "working" || state === "speaking";

  useEffect(() => {
    const el = ring.current;
    if (state !== "listening" || !el) return;
    let frame = 0;
    const draw = () => {
      el.style.transform = `scale(${1 + Math.min(1, level.current ?? 0) * 0.25})`;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      el.style.transform = "";
    };
  }, [state, level]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const active = document.activeElement;
      if (active && active !== document.body && active.closest("button, a, input, [tabindex]")) return;
      e.preventDefault();
      if (!disabled) onTap();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [disabled, onTap]);

  return (
    <div className="fa-micstack">
      <div className="fa-micwrap">
        <span ref={ring} className="fa-ring" data-state={state} aria-hidden="true" />
        <button
          type="button"
          className="fa-mic"
          data-state={state}
          data-pulse={props.pulse && state === "idle" ? "true" : "false"}
          aria-label={WORD[state].replace("…", "")}
          aria-disabled={disabled}
          onClick={() => {
            if (!disabled) onTap();
          }}
          data-testid="mic"
        >
          {state === "working" ? (
            <span className="fa-working-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          ) : (
            <MicGlyph />
          )}
        </button>
      </div>
      <span className="fa-micword" data-state={state} aria-hidden="true">
        {WORD[state]}
      </span>
    </div>
  );
}
