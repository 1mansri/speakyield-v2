"use client";

import { useEffect, useRef, type RefObject } from "react";

export type MicState = "idle" | "listening" | "working" | "speaking";

const LABEL: Record<MicState, string> = {
  idle: "बोलिए",
  listening: "बोलिए… फिर रुकिए",
  working: "सुन लिया…",
  speaking: "सुनिए…",
};

export function MicGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.5V21.5M8.5 21.5h7" />
    </svg>
  );
}

/**
 * The signature interaction (docs/03 "Motion"): a 132 px red button on crosshairs, and a ring that
 * scales with the real input level on each animation frame (transform only, no re-render). The mic is
 * disabled, visibly, while the app speaks or works; the ring keeps moving under reduced motion.
 */
export function MicDock(props: {
  state: MicState;
  level: RefObject<number>;
  pulse?: boolean;
  /** A sentence shown in place of the label: the guided question, or the example while listening. */
  hint?: string | null;
  /** The working label: "सुन लिया…" after speech, "भाव देख रहे हैं…" after a tap. */
  workingLabel?: string;
  onTap: () => void;
  onCancel: () => void;
}) {
  const ring = useRef<HTMLSpanElement>(null);
  const { state, level } = props;

  useEffect(() => {
    if (state !== "listening") return;
    let frame = 0;
    const draw = () => {
      if (ring.current) ring.current.style.transform = `scale(${1 + (level.current ?? 0) * 0.6})`;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [state, level]);

  const disabled = state === "working" || state === "speaking";
  return (
    <div className="fa-micdock">
      <div className="fa-micwrap">
        <button
          type="button"
          className="fa-mic"
          data-state={state}
          data-pulse={props.pulse && state === "idle" ? "true" : "false"}
          aria-label={state === "listening" ? "बोलना पूरा हुआ" : "बोलकर पूछिए"}
          aria-disabled={disabled}
          onClick={() => {
            if (!disabled) props.onTap();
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
        <span ref={ring} className="fa-ring" aria-hidden="true" />
      </div>
      <span
        className="fa-miclabel"
        data-state={state}
        data-long={props.hint ? "true" : "false"}
        data-listening={state === "listening" && props.hint ? "true" : "false"}
        aria-live="polite"
      >
        {state === "working" ? (props.workingLabel ?? LABEL.working) : (props.hint ?? LABEL[state])}
      </span>
      {state === "listening" && (
        <button type="button" className="fa-btn fa-cancel" aria-label="रोकिए" onClick={props.onCancel}>
          ✕
        </button>
      )}
    </div>
  );
}
