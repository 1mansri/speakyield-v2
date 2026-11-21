"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Approve or Block one profile (admin; docs/07 B1). Blocking asks once more on the same spot (no
 * dialog), because a blocked profile leaves the waiting list. The list re-renders after the answer.
 */
export function DecisionButtons({ kind, id, name }: { kind: "buyers" | "partners"; id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"approve" | "block" | null>(null);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [failed, setFailed] = useState(false);

  async function decide(decision: "approve" | "block") {
    if (busy) return;
    setBusy(decision);
    setFailed(false);
    const res = await fetch(`/api/v1/admin/${kind}/${id}/${decision}`, { method: "POST" }).catch(() => null);
    setBusy(null);
    setConfirmBlock(false);
    if (res?.ok) router.refresh();
    else setFailed(true);
  }

  return (
    <div className="acts">
      {confirmBlock ? (
        <>
          <button className="btn" type="button" aria-busy={busy === "block"} aria-label={`Block ${name}`} onClick={() => decide("block")}>
            Block
          </button>
          <button className="lnk" type="button" onClick={() => setConfirmBlock(false)}>
            Keep waiting
          </button>
        </>
      ) : (
        <>
          <button className="btn" type="button" aria-busy={busy === "approve"} aria-label={`Approve ${name}`} onClick={() => decide("approve")}>
            Approve
          </button>
          <button className="btn quiet" type="button" aria-label={`Block ${name}…`} onClick={() => setConfirmBlock(true)}>
            Block…
          </button>
        </>
      )}
      <p className="err" aria-live="polite">
        {failed ? "Not saved. Check the connection and try again." : confirmBlock ? `Block ${name}? They will not reach farmers.` : ""}
      </p>
    </div>
  );
}
