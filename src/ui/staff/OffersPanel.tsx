"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Offer } from "@/core/domain/offer";
import { netPaisePerQtl } from "@/core/pricing/offerNet";
import type { ChoiceCrop, ChoiceVillage } from "@/core/ports/profileChoicesRepo";
import { clockText } from "@/core/replies/offerReply";
import { STAFF_TEXT } from "./content";
import { OfferForm } from "./OfferForm";
import { bpsToPercentText, perQtlToPerUnitText } from "./offerMath";

const T = STAFF_TEXT.offers;
const UNIT_HI = { kg: "किलो", quintal: "क्विंटल" } as const;

/** The buyer's live offers, each with Change and Remove, and the form to set one (B2). */
export function OffersPanel({ offers, crops, villages }: { offers: Offer[]; crops: ChoiceCrop[]; villages: ChoiceVillage[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Offer | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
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
                  </dl>
                  <div className="acts">
                    <button className="btn quiet" type="button" onClick={() => startEdit(o)}>
                      {T.change}
                    </button>
                    <button className="lnk" type="button" aria-busy={busyId === o.id} onClick={() => withdraw(o.id)}>
                      {T.withdraw}
                    </button>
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
