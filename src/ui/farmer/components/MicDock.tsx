"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";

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
 * The signature interaction (docs/03 "Motion"): a 132 px sindoor button in the landing page's
 * double ink outline, and a ring that scales with the real input level on each animation frame
 * (transform only, written to the element, no re-render). The mic is disabled, visibly, while the
 * app speaks or works; the ring keeps moving under reduced motion. On a keyboard, Space or Enter
 * presses the mic whenever no other control has focus (docs/03 "Responsiveness", desktop).
 * `before` and `after` sit beside the mic (the answer screen's two buttons).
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
  before?: ReactNode;
  after?: ReactNode;
}) {
  const ring = useRef<HTMLSpanElement>(null);
  const { state, level, onTap } = props;
  const disabled = state === "working" || state === "speaking";

  useEffect(() => {
    const el = ring.current;
    if (state !== "listening" || !el) return;
    let frame = 0;
    const draw = () => {
      el.style.transform = `scale(${1 + Math.min(1, level.current ?? 0) * 0.35})`;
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
    <div className="fa-micdock" data-sides={props.before || props.after ? "true" : "false"}>
      {props.before && <div className="fa-micside">{props.before}</div>}
      <div className="fa-micstack">
        <div className="fa-micwrap">
          <span ref={ring} className="fa-ring" aria-hidden="true" />
          <button
            type="button"
            className="fa-mic"
            data-state={state}
            data-pulse={props.pulse && state === "idle" ? "true" : "false"}
            aria-label={state === "listening" ? "बोलना पूरा हुआ" : "बोलकर पूछिए"}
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
          {state === "listening" && (
            <button type="button" className="fa-cancel" aria-label="रोकिए" onClick={props.onCancel}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>
        <span
          className="fa-miclabel"
          data-state={state}
          data-long={props.hint ? "true" : "false"}
          aria-live="polite"
        >
          {state === "working" ? (props.workingLabel ?? LABEL.working) : (props.hint ?? LABEL[state])}
        </span>
      </div>
      {props.after && <div className="fa-micside">{props.after}</div>}
    </div>
  );
}
