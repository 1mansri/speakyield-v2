"use client";

import { useState, type FormEvent } from "react";
import { VALIDITY, type Deduction, type Offer, type Validity } from "@/core/domain/offer";
import type { ChoiceCrop, ChoiceVillage } from "@/core/ports/profileChoicesRepo";
import { STAFF_TEXT } from "./content";
import { Chips, FieldError, TextField } from "./fields";
import { bpsToPercentText, kgToQuintalsText, percentToBps, perQtlToPerUnitText, perUnitToPerQtl, quintalsToKg, type Unit } from "./offerMath";

const T = STAFF_TEXT.offers;
const E = T.errors;
const UNIT_HI: Record<Unit, string> = { kg: "किलो", quintal: "क्विंटल" };

type Field = Exclude<keyof typeof E, "failed" | "withdrawFailed">;
type DeductionRow = { labelHi: string; kind: Deduction["kind"]; amount: string };

/**
 * Set or change one crop's offer (D48 e, docs/07 B2). The buyer types the price per the crop's own
 * unit and quantities in quintals; every deduction they will make is listed here or cannot be made.
 */
export function OfferForm({ crops, villages, editing, onDone }: { crops: ChoiceCrop[]; villages: ChoiceVillage[]; editing: Offer | null; onDone: () => void }) {
  const firstUnit = (cropId: number | null): Unit => crops.find((c) => c.id === cropId)?.unitDisplay ?? "kg";
  const [cropId, setCropId] = useState<number | null>(editing?.cropId ?? null);
  const unit = firstUnit(cropId);
  const [price, setPrice] = useState(editing ? perQtlToPerUnitText(editing.pricePaisePerQtl, firstUnit(editing.cropId)) : "");
  const [rows, setRows] = useState<DeductionRow[]>(
    editing?.deductions.map((d) => ({
      labelHi: d.labelHi,
      kind: d.kind,
      amount: d.kind === "bps" ? bpsToPercentText(d.amount) : perQtlToPerUnitText(d.amount, firstUnit(editing.cropId)),
    })) ?? [],
  );
  const [minQ, setMinQ] = useState(editing ? kgToQuintalsText(editing.minKg) : "");
  const [maxQ, setMaxQ] = useState(editing ? kgToQuintalsText(editing.maxKg) : "");
  const [villageIds, setVillageIds] = useState<number[]>(editing?.pickupVillageIds ?? villages.map((v) => v.id));
  const [collects, setCollects] = useState(editing?.buyerCollects ?? false);
  const [validFor, setValidFor] = useState<Validity | null>(null);
  const [bad, setBad] = useState<Set<Field>>(new Set());
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const err = (f: Field) => (bad.has(f) ? E[f] : null);

  const setRow = (i: number, change: Partial<DeductionRow>) => setRows((old) => old.map((r, j) => (j === i ? { ...r, ...change } : r)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const local = new Set<Field>();
    const pricePaise = perUnitToPerQtl(price, unit);
    const deductions = rows.map((r) => ({ labelHi: r.labelHi, kind: r.kind, amount: r.kind === "bps" ? percentToBps(r.amount) : perUnitToPerQtl(r.amount, unit) }));
    const minKg = quintalsToKg(minQ);
    const maxKg = quintalsToKg(maxQ);
    if (cropId === null) local.add("cropId");
    if (pricePaise === null) local.add("pricePaisePerQtl");
    if (deductions.some((d) => d.amount === null || !d.labelHi.trim())) local.add("deductions");
    if (minKg === null || maxKg === null) local.add("quantity");
    if (!validFor) local.add("validFor");
    if (local.size) {
      setBad(local);
      requestAnimationFrame(() => document.querySelector<HTMLElement>(".f [data-invalid] input")?.focus());
      return;
    }

    setBusy(true);
    setFailed(false);
    const res = await fetch("/api/v1/buyers/me/offers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cropId, pricePaisePerQtl: pricePaise, deductions, minKg, maxKg, pickupVillageIds: villageIds, buyerCollects: collects, validFor }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setBad(new Set());
      onDone();
      return;
    }
    const data = (await res?.json().catch(() => null)) as { error?: { fields?: string[] } } | null;
    const fields = (data?.error?.fields ?? []).filter((f): f is Field => f in E && f !== "failed" && f !== "withdrawFailed");
    setBad(new Set(fields));
    setFailed(fields.length === 0);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".f [data-invalid] input")?.focus());
  }

  return (
    <form className="f offer-form" onSubmit={submit} noValidate aria-labelledby="offer-form-title">
      <h2 id="offer-form-title">{editing ? T.editTitle : T.newTitle}</h2>
      {editing ? null : (
        <Chips name="crop" legend={T.crop} multiple={false} choices={crops.map((c) => ({ id: c.id, label: c.nameHi }))} value={cropId} onChange={(x) => setCropId(x as number)} error={err("cropId")} />
      )}
      <TextField name="price" label={`${T.pricePer} ${UNIT_HI[unit]}`} inputMode="text" value={price} onChange={setPrice} error={err("pricePaisePerQtl")} maxLength={10} />

      <fieldset data-invalid={bad.has("deductions") ? "" : undefined} aria-describedby="f-deductions-hint f-deductions-err">
        <legend>{T.deductions}</legend>
        <p className="hint" id="f-deductions-hint">
          {T.deductionsHint}
        </p>
        <ul className="deductions">
          {rows.map((r, i) => (
            <li key={i} className="deduction">
              <label className="lb" htmlFor={`f-ded-name-${i}`}>
                {T.deductionName}
              </label>
              <input id={`f-ded-name-${i}`} type="text" value={r.labelHi} maxLength={40} list="deduction-presets" onChange={(e) => setRow(i, { labelHi: e.target.value })} />
              <label className="lb" htmlFor={`f-ded-amount-${i}`}>
                {T.deductionAmount}
              </label>
              <div className="ded-amount">
                <input id={`f-ded-amount-${i}`} type="text" inputMode="decimal" value={r.amount} maxLength={10} onChange={(e) => setRow(i, { amount: e.target.value })} />
                <div className="chips" role="radiogroup" aria-label={T.deductionAmount}>
                  {(["bps", "paise_per_qtl"] as const).map((k) => (
                    <label className="chip" key={k}>
                      <input type="radio" name={`ded-kind-${i}`} checked={r.kind === k} onChange={() => setRow(i, { kind: k })} />
                      <span>{k === "bps" ? T.percent : `${T.fixedPer} ${UNIT_HI[unit]}`}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button type="button" className="lnk" onClick={() => setRows((old) => old.filter((_, j) => j !== i))}>
                {T.removeDeduction}
              </button>
            </li>
          ))}
        </ul>
        <datalist id="deduction-presets">
          {T.presets.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <button type="button" className="btn quiet" onClick={() => setRows((old) => [...old, { labelHi: "", kind: "bps", amount: "" }])}>
          {T.addDeduction}
        </button>
        <FieldError id="f-deductions-err" message={err("deductions")} />
      </fieldset>

      <div className="pair" data-invalid={bad.has("quantity") ? "" : undefined}>
        <TextField name="minQ" label={T.qtyMin} inputMode="text" value={minQ} onChange={setMinQ} error={null} maxLength={8} />
        <TextField name="maxQ" label={T.qtyMax} inputMode="text" value={maxQ} onChange={setMaxQ} error={null} maxLength={8} />
      </div>
      <FieldError id="f-quantity-err" message={err("quantity")} />

      <Chips name="villages" legend={T.villages} multiple choices={villages.map((v) => ({ id: v.id, label: v.nameHi }))} value={villageIds} onChange={(x) => setVillageIds(x as number[])} error={err("pickupVillageIds")} />

      <div>
        <label className="tick">
          <input type="checkbox" checked={collects} onChange={(e) => setCollects(e.target.checked)} aria-describedby="f-collects-hint" />
          {T.collects}
        </label>
        <p className="hint" id="f-collects-hint">
          {T.collectsHint}
        </p>
      </div>

      <Chips name="validFor" legend={T.validity} multiple={false} choices={VALIDITY.map((v) => ({ id: v, label: T.validFor[v] }))} value={validFor} onChange={(x) => setValidFor(x as Validity)} error={err("validFor")} />

      <FieldError id="f-offer-err" message={failed ? E.failed : null} />
      <div className="acts">
        <button className="btn" type="submit" aria-busy={busy}>
          {editing ? T.saveChange : T.save}
        </button>
        {editing ? (
          <button className="lnk" type="button" onClick={onDone}>
            {T.cancel}
          </button>
        ) : null}
      </div>
    </form>
  );
}
