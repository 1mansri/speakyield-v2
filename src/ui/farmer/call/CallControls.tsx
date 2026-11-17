import type { ReactNode } from "react";

/**
 * The bottom of a call screen (D47): a side control, the mic in the middle, a side control. Each
 * side control is a 64 px round button with one or two short words under it, and the whole column
 * is the target. Words are measured to fit at 320 px and never wrap (docs/13 "Button words").
 */
export function CallControls(props: { left?: ReactNode; mid?: ReactNode; right?: ReactNode }) {
  return (
    <div className="fa-ctl" data-mic={props.mid ? "true" : "false"}>
      <div className="fa-ctl-side">{props.left}</div>
      <div className="fa-ctl-mid">{props.mid}</div>
      <div className="fa-ctl-side">{props.right}</div>
    </div>
  );
}

export function SideControl(props: { icon: ReactNode; word: string; onPress: () => void; testId?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      className="fa-side"
      onClick={() => {
        if (!props.disabled) props.onPress();
      }}
      aria-disabled={props.disabled ? "true" : undefined}
      data-testid={props.testId}
    >
      <span className="fa-side-icon">{props.icon}</span>
      <span className="fa-side-word">{props.word}</span>
    </button>
  );
}
