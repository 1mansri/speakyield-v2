"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { ChoiceCrop, ChoiceMarket } from "@/core/ports/profileChoicesRepo";
import { STAFF_TEXT } from "./content";
import { AgreeBox, Chips, FieldError, TextField } from "./fields";
import { sendProfile } from "./sendProfile";

const T = STAFF_TEXT.buyer;
const E = STAFF_TEXT.errors;

export type BuyerFormValues = { businessName: string; town: string; phone: string; cropIds: number[]; receivingMarketId: number | null; gstin: string };

type Field = keyof typeof E;

/** The buyer's profile form (docs/07 B1). Saving sends PUT /api/v1/buyers/me, then shows the saved profile. */
export function BuyerForm({ crops, markets, initial, editing }: { crops: ChoiceCrop[]; markets: ChoiceMarket[]; initial: BuyerFormValues; editing: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  // Never pre-ticked: each save records agreement to the current notice (D48 c).
  const [agreed, setAgreed] = useState(false);
  const [bad, setBad] = useState<Set<Field>>(new Set());
  const [formError, setFormError] = useState<string | null>(null);
  const [phoneTaken, setPhoneTaken] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof BuyerFormValues>(key: K, value: BuyerFormValues[K]) => setV((old) => ({ ...old, [key]: value }));
  const err = (f: Field) => (bad.has(f) ? E[f] : null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFormError(null);
    const result = await sendProfile("/api/v1/buyers/me", { ...v, receivingMarketId: v.receivingMarketId ?? 0, agreed });
    setBusy(false);
    if (result.ok) {
      setBad(new Set());
      setPhoneTaken(false);
      // Back to the plain page (no ?edit), which shows the saved profile and its status.
      router.replace("/buyer");
      router.refresh();
      return;
    }
    setPhoneTaken(result.code === "PHONE_TAKEN");
    setBad(new Set(result.fields.filter((f): f is Field => f in E)));
    setFormError(result.code === "OTHER_ROLE" ? E.otherRole : result.fields.length || result.code === "PHONE_TAKEN" ? null : E.failed);
    // Move to the first field that needs fixing, once the errors are on screen.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".f [data-invalid] input")?.focus());
  }

  const phoneError = phoneTaken ? E.phoneTaken : err("phone");

  return (
    <form className="f" onSubmit={submit} noValidate>
      <TextField name="businessName" label={T.businessName} value={v.businessName} onChange={(x) => set("businessName", x)} error={err("businessName")} autoComplete="organization" maxLength={80} />
      <TextField name="town" label={T.town} value={v.town} onChange={(x) => set("town", x)} error={err("town")} autoComplete="address-level2" maxLength={60} />
      <TextField name="phone" label={T.phone} type="tel" inputMode="tel" value={v.phone} onChange={(x) => set("phone", x)} error={phoneError} hint={T.phoneHint} autoComplete="tel-national" maxLength={16} />
      <Chips name="crops" legend={T.crops} multiple choices={crops.map((c) => ({ id: c.id, label: c.nameHi }))} value={v.cropIds} onChange={(x) => set("cropIds", x as number[])} error={err("cropIds")} />
      <Chips
        name="market"
        legend={T.market}
        multiple={false}
        choices={markets.map((m) => ({ id: m.id, label: m.nameHi }))}
        value={v.receivingMarketId}
        onChange={(x) => set("receivingMarketId", x as number)}
        error={err("receivingMarketId")}
        hint={T.marketHint}
      />
      <TextField name="gstin" label={T.gstin} value={v.gstin} onChange={(x) => set("gstin", x.toUpperCase())} error={err("gstin")} maxLength={15} autoComplete="off" />
      <AgreeBox notice={T.notice} label={STAFF_TEXT.agree} checked={agreed} onChange={setAgreed} error={err("agreed")} />
      <FieldError id="f-form-err" message={formError} />
      <button className="btn" type="submit" aria-busy={busy}>
        {editing ? T.saveAgain : T.save}
      </button>
    </form>
  );
}
