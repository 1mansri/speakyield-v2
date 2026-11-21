"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { VEHICLES, type Vehicle } from "@/core/domain/staff";
import type { ChoiceVillage } from "@/core/ports/profileChoicesRepo";
import { STAFF_TEXT } from "./content";
import { AgreeBox, Chips, FieldError, TextField } from "./fields";
import { sendProfile } from "./sendProfile";

const T = STAFF_TEXT.partner;
const E = STAFF_TEXT.errors;

export type PartnerFormValues = { name: string; phone: string; vehicle: Vehicle | null; capacityKg: string; serviceVillageIds: number[] };

type Field = keyof typeof E;

/** The delivery partner's profile form (docs/07 B1). Saving sends PUT /api/v1/partners/me, then shows the saved profile. */
export function PartnerForm({ villages, initial, editing }: { villages: ChoiceVillage[]; initial: PartnerFormValues; editing: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  // Never pre-ticked: each save records agreement to the current notice (D48 c).
  const [agreed, setAgreed] = useState(false);
  const [bad, setBad] = useState<Set<Field>>(new Set());
  const [formError, setFormError] = useState<string | null>(null);
  const [phoneTaken, setPhoneTaken] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof PartnerFormValues>(key: K, value: PartnerFormValues[K]) => setV((old) => ({ ...old, [key]: value }));
  const err = (f: Field) => (bad.has(f) ? E[f] : null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFormError(null);
    const capacity = Number(v.capacityKg.replace(/[^\d]/g, ""));
    const result = await sendProfile("/api/v1/partners/me", { ...v, vehicle: v.vehicle ?? "", capacityKg: Number.isFinite(capacity) ? capacity : 0, agreed });
    setBusy(false);
    if (result.ok) {
      setBad(new Set());
      setPhoneTaken(false);
      // Back to the plain page (no ?edit), which shows the saved profile and its status.
      router.replace("/delivery");
      router.refresh();
      return;
    }
    setPhoneTaken(result.code === "PHONE_TAKEN");
    setBad(new Set(result.fields.filter((f): f is Field => f in E)));
    setFormError(result.code === "OTHER_ROLE" ? E.otherRole : result.fields.length || result.code === "PHONE_TAKEN" ? null : E.failed);
    // Move to the first field that needs fixing, once the errors are on screen.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".f [data-invalid] input")?.focus());
  }

  return (
    <form className="f" onSubmit={submit} noValidate>
      <TextField name="name" label={T.name} value={v.name} onChange={(x) => set("name", x)} error={err("name")} autoComplete="name" maxLength={80} />
      <TextField
        name="phone"
        label={T.phone}
        type="tel"
        inputMode="tel"
        value={v.phone}
        onChange={(x) => set("phone", x)}
        error={phoneTaken ? E.phoneTaken : err("phone")}
        hint={T.phoneHint}
        autoComplete="tel-national"
        maxLength={16}
      />
      <Chips
        name="vehicle"
        legend={T.vehicle}
        multiple={false}
        choices={VEHICLES.map((id) => ({ id, label: STAFF_TEXT.vehicles[id] }))}
        value={v.vehicle}
        onChange={(x) => set("vehicle", x as Vehicle)}
        error={err("vehicle")}
      />
      <TextField name="capacity" label={T.capacity} inputMode="numeric" value={v.capacityKg} onChange={(x) => set("capacityKg", x)} error={err("capacityKg")} hint={T.capacityHint} maxLength={6} />
      <Chips
        name="villages"
        legend={T.villages}
        multiple
        choices={villages.map((x) => ({ id: x.id, label: x.nameHi }))}
        value={v.serviceVillageIds}
        onChange={(x) => set("serviceVillageIds", x as number[])}
        error={err("serviceVillageIds")}
      />
      <AgreeBox notice={T.notice} label={STAFF_TEXT.agree} checked={agreed} onChange={setAgreed} error={err("agreed")} />
      <FieldError id="f-form-err" message={formError} />
      <button className="btn" type="submit" aria-busy={busy}>
        {editing ? T.saveAgain : T.save}
      </button>
    </form>
  );
}
