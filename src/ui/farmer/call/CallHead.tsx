import type { ReactNode } from "react";
import { AgentAvatar } from "./Avatar";

/**
 * The top of every call screen (D47): the grommet hem of the tarp, the agent's face, its name and
 * one status word for what it is doing now (docs/03 "States"). No call timer: this is not a phone
 * call, and a running timer can make a farmer fear a charge. `right` holds मदद or वापस; `faces`
 * replaces the single avatar when more people are on the call (the story's deal scene).
 */
export function CallHead(props: {
  status: string;
  listening?: boolean;
  right?: ReactNode;
  name?: string;
  faces?: ReactNode;
  /** The story draws one hem above all its scenes. */
  hem?: boolean;
}) {
  return (
    <>
      {props.hem !== false && <div className="fa-hem" aria-hidden="true" />}
      <header className="fa-head">
        {props.faces ?? <AgentAvatar size="sm" />}
        <div className="fa-who">
          <b>{props.name ?? "AI एजेंट"}</b>
          <span className="fa-status" data-listening={props.listening ? "true" : "false"}>
            {props.status}
          </span>
        </div>
        {props.right}
      </header>
    </>
  );
}
