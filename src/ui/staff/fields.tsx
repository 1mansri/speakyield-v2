"use client";

import type { ReactNode } from "react";

/** The staff forms' fields: the early-access form's language (docs/10), labels always visible. */

export function FieldError({ id, message }: { id: string; message: string | null }) {
  return (
    <p className="err" id={id} aria-live="polite">
      {message ?? ""}
    </p>
  );
}

type TextFieldProps = {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  hint?: string;
  type?: "text" | "tel" | "number";
  inputMode?: "text" | "numeric" | "tel";
  autoComplete?: string;
  maxLength?: number;
};

export function TextField({ name, label, value, onChange, error, hint, type = "text", inputMode, autoComplete, maxLength }: TextFieldProps) {
  const id = `f-${name}`;
  const described = [hint ? `${id}-hint` : null, `${id}-err`].filter(Boolean).join(" ");
  return (
    <div data-invalid={error ? "" : undefined}>
      <label className="lb" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={described}
      />
      {hint ? (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      <FieldError id={`${id}-err`} message={error} />
    </div>
  );
}

type Choice = { id: number | string; label: string };

type ChipsProps = {
  name: string;
  legend: string;
  choices: Choice[];
  error: string | null;
  hint?: string;
} & ({ multiple: true; value: (number | string)[]; onChange: (value: (number | string)[]) => void } | { multiple: false; value: number | string | null; onChange: (value: number | string) => void });

export function Chips(props: ChipsProps) {
  const { name, legend, choices, error, hint } = props;
  const errId = `f-${name}-err`;
  const isOn = (id: number | string) => (props.multiple ? props.value.includes(id) : props.value === id);
  const toggle = (id: number | string) => {
    if (props.multiple) props.onChange(isOn(id) ? props.value.filter((v) => v !== id) : [...props.value, id]);
    else props.onChange(id);
  };
  return (
    <fieldset aria-describedby={errId} data-invalid={error ? "" : undefined}>
      <legend>{legend}</legend>
      <div className="chips">
        {choices.map((c) => (
          <label className="chip" key={c.id}>
            <input type={props.multiple ? "checkbox" : "radio"} name={name} checked={isOn(c.id)} onChange={() => toggle(c.id)} />
            <span>{c.label}</span>
          </label>
        ))}
      </div>
      {hint ? <p className="hint">{hint}</p> : null}
      <FieldError id={errId} message={error} />
    </fieldset>
  );
}

export function AgreeBox({ notice, label, checked, onChange, error }: { notice: ReactNode; label: string; checked: boolean; onChange: (v: boolean) => void; error: string | null }) {
  return (
    <div className="agree">
      <p id="f-agree-notice">{notice}</p>
      <label className="tick">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-describedby="f-agree-notice f-agree-err" />
        {label}
      </label>
      <FieldError id="f-agree-err" message={error} />
    </div>
  );
}
