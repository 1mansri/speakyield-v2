import type { ReactNode } from "react";

export type Speaker = "agent" | "you" | "buyer" | "hint";

/**
 * One thing said on the call, as a card (D47): the agent's in white on the left, the farmer's in
 * maize on the right, the buyer's in pale blue; `hint` is the see-through card for an example.
 * No "X ने कहा" labels: colour and side already say who spoke. `label` names a speaker only where a
 * third person is on the call. `glyph` marks a message (no network, no mic, not understood).
 */
export function Said(props: {
  who: Speaker;
  children: ReactNode;
  label?: string;
  glyph?: ReactNode;
  testId?: string;
  shown?: boolean;
  on?: boolean;
  className?: string;
  /** A message that appears on its own (no network, no mic): announced to screen readers. */
  live?: boolean;
}) {
  const cls = ["fa-said", props.className].filter(Boolean).join(" ");
  return (
    <div
      className={cls}
      data-who={props.who}
      data-shown={props.shown === false ? "false" : "true"}
      data-on={props.on ? "true" : "false"}
      role={props.live ? "status" : undefined}
    >
      {props.label && <small className="fa-said-label">{props.label}</small>}
      {props.glyph && <span className="fa-said-glyph">{props.glyph}</span>}
      <p className="fa-said-text" data-testid={props.testId}>
        {props.children}
      </p>
    </div>
  );
}
