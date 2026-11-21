"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Offer } from "@/core/domain/offer";
import { netPaisePerQtl } from "@/core/pricing/offerNet";
import type { ChoiceCrop, ChoiceVillage } from "@/core/ports/profileChoicesRepo";
import { clockText } from "@/core/replies/offerReply";
import { STAFF_TEXT } from "./content";
import { OfferForm } from "./OfferForm";
import { bpsToPercentText, perQtlToPerUnitText } from "./offerMath";

const T = STAFF_TEXT.offers;
const UNIT_HI = { kg: "किलो", quintal: "क्विंटल" } as const;
/** docs/07 B2, B3: a change made on a call shows here within 3 s. */
const LIVE_MS = 3_000;

const signature = (offers: Pick<Offer, "id">[]) => offers.map((o) => o.id).join(",");

/**
 * Asks for the live offers every few seconds while the page is visible, and refreshes the page
 * only when the set changed (a change by call, an offer that ran out, another tab).
 */
function useLiveOffers(current: string) {
  const router = useRouter();
  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      const res = await fetch("/api/v1/buyers/me/offers", { cache: "no-store" }).catch(() => null);
      const data = (await res?.json().catch(() => null)) as { offers?: Pick<Offer, "id">[] } | null;
      if (!stopped && data?.offers && signature(data.offers) !== current) router.refresh();
    };
    const timer = setInterval(() => void tick(), LIVE_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [current, router]);
}

/**
 * The buyer's live offers, each with Change and Remove, and the form to set one (B2). An offer set
 * on a call shows the call's id and a "not me" button (docs/06 Part B: a spoofed caller number).
 */
export function OffersPanel({ offers, crops, villages }: { offers: Offer[]; crops: ChoiceCrop[]; villages: ChoiceVillage[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Offer | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  /** "Not me" takes two taps: the first asks, the second withdraws and tells an admin. */
  const [askingId, setAskingId] = useState<string | null>(null);
  useLiveOffers(signature(offers));
  const cropOf = (id: number) => crops.find((c) => c.id === id);

  async function withdraw(id: string) {
    if (busyId) return;
    setBusyId(id);
    setFailedId(null);
    const res = await fetch(`/api/v1/buyers/me/offers/${id}/withdraw`, { method: "POST" }).catch(() => null);
    setBusyId(null);
    if (res?.ok) router.refresh();
    else setFailedId(id);
  }

  async function disown(id: string) {
    if (busyId) return;
    if (askingId !== id) {
      setAskingId(id);
      return;
    }
    setBusyId(id);
    setFailedId(null);
    const res = await fetch(`/api/v1/buyers/me/offers/${id}/disown`, { method: "POST" }).catch(() => null);
    setBusyId(null);
    setAskingId(null);
    if (res?.ok) router.refresh();
    else setFailedId(id);
  }

  /** The form re-renders with this offer; move to it so the change is in view. */
  const startEdit = (o: Offer) => {
    setEditing(o);
    requestAnimationFrame(() => document.getElementById("offer-form-title")?.scrollIntoView({ block: "start" }));
  };

  const done = () => {
    setEditing(null);
    router.refresh();
  };

  return (
    <>
      <section className="queue offers" aria-labelledby="offers-title">
        <h2 id="offers-title">{T.title}</h2>
        {offers.length === 0 ? (
          <p>{T.none}</p>
        ) : (
          <ul className="rows">
            {offers.map((o) => {
              const crop = cropOf(o.cropId);
              const unit = crop?.unitDisplay ?? "quintal";
              const unitHi = UNIT_HI[unit];
              const deductions = o.deductions.map((d) => `${d.labelHi} ${d.kind === "bps" ? `${bpsToPercentText(d.amount)}%` : `₹${perQtlToPerUnitText(d.amount, unit)}`}`);
              return (
                <li className="row" key={o.id}>
                  <h3>
                    {crop?.nameHi ?? o.cropId}: <span lang="en">₹{perQtlToPerUnitText(o.pricePaisePerQtl, unit)}</span> {unitHi}
                  </h3>
                  <dl>
                    <dt>{T.net}</dt>
                    <dd>
                      ₹{perQtlToPerUnitText(netPaisePerQtl(o), unit)} {unitHi}
                    </dd>
                    <dt>{T.deductions}</dt>
                    <dd>{deductions.length ? deductions.join(", ") : T.noDeductions}</dd>
                    <dt>{T.villages}</dt>
                    <dd>
                      {o.pickupVillageIds.length} {T.villagesCount}
                      {o.buyerCollects ? `, ${T.collectsShort}` : ""}
                    </dd>
                    <dt>{T.validity}</dt>
                    <dd>
                      {clockText(o.validUntil)} {T.until}
                    </dd>
                    <dt>{T.setAt}</dt>
                    <dd>
                      {clockText(o.createdAt)}
                      {o.setVia === "call" ? (
                        <>
                          , {T.byCall} <code className="callid">{o.setCallInteractionId}</code>
                        </>
                      ) : null}
                    </dd>
                  </dl>
                  <div className="acts">
                    <button className="btn quiet" type="button" onClick={() => startEdit(o)}>
                      {T.change}
                    </button>
                    <button className="lnk" type="button" aria-busy={busyId === o.id} onClick={() => withdraw(o.id)}>
                      {T.withdraw}
                    </button>
                    {o.setVia === "call" ? (
                      <button className="lnk danger" type="button" aria-busy={busyId === o.id} onClick={() => disown(o.id)}>
                        {askingId === o.id ? T.notMeSure : T.notMe}
                      </button>
                    ) : null}
                    <p className="err" aria-live="polite">
                      {failedId === o.id ? T.errors.withdrawFailed : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <OfferForm key={editing?.id ?? "new"} crops={crops} villages={villages} editing={editing} onDone={done} />
    </>
  );
}
