"use client";

import { useState } from "react";
import { STAFF_TEXT } from "./content";

const T = STAFF_TEXT.availability;

/**
 * Whether the agent may call this buyer about a sale (D48 f). A native switch: a button with
 * role="switch" and aria-checked; the state is shown in words too, never by colour alone.
 */
export function AvailabilitySwitch({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    if (busy) return;
    const next = !on;
    setBusy(true);
    setFailed(false);
    const res = await fetch("/api/v1/buyers/me/availability", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ available: next }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) setOn(next);
    else setFailed(true);
  }

  return (
    <section className="avail" aria-labelledby="avail-label">
      <div className="avail-row">
        <span id="avail-label" className="avail-label">
          {T.label}
        </span>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="avail-label" aria-describedby="avail-hint" aria-busy={busy} className="switch" onClick={toggle}>
          <span className="switch-track" aria-hidden="true">
            <span className="switch-knob" />
          </span>
          <span className="switch-word">{on ? T.on : T.off}</span>
        </button>
      </div>
      <p id="avail-hint" className="hint">
        {T.hint}
      </p>
      <p className="err" aria-live="polite">
        {failed ? T.failed : ""}
      </p>
    </section>
  );
}
