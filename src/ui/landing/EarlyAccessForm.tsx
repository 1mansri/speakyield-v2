"use client";

import { useEffect, useRef, useState } from "react";
import { EARLY_ACCESS_INTERESTS, EARLY_ACCESS_ROLES, parseContact } from "@/core/domain/earlyAccess";
import { PAGE } from "./content";
import { T } from "./T";

type Field = "name" | "contact" | "role";
type Status = "idle" | "sending" | "sent" | "failed" | "too_many";

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
const pageLang = (): "hi" | "en" => (document.querySelector(".gp")?.getAttribute("data-lang") === "en" ? "en" : "hi");
const announce = (state: "sent" | "reset") => window.dispatchEvent(new CustomEvent("sy:form", { detail: { state } }));

/**
 * The early-access form (D44): checks the fields in the page, then POSTs /api/v1/early-access,
 * which saves the request; a background job emails it to the team. It says "received" only after
 * the server has saved it; when it could not, it says so and gives the address. The same request
 * id is sent on a retry, so a second press never makes a second request.
 */
export function EarlyAccessForm() {
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);
  const requestId = useRef<string | null>(null);
  const openedAt = useRef(0);
  const [errors, setErrors] = useState<Field[]>([]);
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    openedAt.current = performance.now();
  }, []);

  function check(data: FormData): Field[] {
    const bad: Field[] = [];
    if (!String(data.get("name") ?? "").trim()) bad.push("name");
    if (!parseContact(String(data.get("contact") ?? ""))) bad.push("contact");
    if (!data.get("role")) bad.push("role");
    return bad;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const data = new FormData(event.currentTarget);
    const bad = check(data);
    setErrors(bad);
    if (bad.length) {
      form.current?.querySelector<HTMLElement>(`[name="${bad[0]}"]`)?.focus();
      return;
    }
    requestId.current ??= newId();
    setStatus("sending");
    try {
      const response = await fetch("/api/v1/early-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: requestId.current,
          name: String(data.get("name") ?? ""),
          contact: String(data.get("contact") ?? ""),
          role: String(data.get("role") ?? ""),
          interests: data.getAll("interest").map(String),
          message: String(data.get("message") ?? ""),
          language: pageLang(),
          website: String(data.get("website") ?? ""),
          fillMs: Math.round(performance.now() - openedAt.current),
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (response.status === 422) {
        const body = (await response.json()) as { fields?: Field[] };
        setErrors(body.fields ?? []);
        setStatus("idle");
        return;
      }
      if (response.status === 429) {
        setStatus("too_many");
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      setStatus("sent");
      announce("sent");
      requestAnimationFrame(() => done.current?.focus({ preventScroll: true }));
    } catch {
      setStatus("failed");
    }
  }

  function again() {
    form.current?.reset();
    requestId.current = null;
    openedAt.current = performance.now();
    setErrors([]);
    setStatus("idle");
    announce("reset");
    requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>("input")?.focus());
  }

  const invalid = (f: Field) => errors.includes(f);
  const error = (f: Field) => (
    <p className="err" id={`e-${f}`} role="alert">
      {invalid(f) ? <T v={PAGE.form.errors[f]} /> : null}
    </p>
  );
  // Re-check as the visitor fixes a field that was flagged.
  const onInput = () => {
    if (errors.length && form.current) setErrors(check(new FormData(form.current)));
  };

  return (
    <>
      <form ref={form} className="form" noValidate onSubmit={submit} onInput={onInput} hidden={status === "sent"} aria-labelledby="ea-h">
        <h2 id="ea-h">
          <T v={PAGE.form.title} />
        </h2>
        <p className="trust">
          <T v={PAGE.form.trust} />
        </p>
        <div className="f">
          <div data-field data-invalid={invalid("name") || undefined}>
            <label className="lb" htmlFor="f-name">
              <T v={PAGE.form.name} />
            </label>
            <input id="f-name" name="name" type="text" autoComplete="name" maxLength={80} aria-invalid={invalid("name")} aria-describedby="e-name" />
            {error("name")}
          </div>
          <div data-field data-invalid={invalid("contact") || undefined}>
            <label className="lb" htmlFor="f-contact">
              <T v={PAGE.form.contact} />
            </label>
            <input id="f-contact" name="contact" type="text" autoComplete="email" inputMode="email" maxLength={120} aria-invalid={invalid("contact")} aria-describedby="e-contact" />
            {error("contact")}
          </div>
          <fieldset data-field data-invalid={invalid("role") || undefined} aria-describedby="e-role">
            <legend>
              <T v={PAGE.form.role} />
            </legend>
            <div className="chips">
              {EARLY_ACCESS_ROLES.map((r) => (
                <label className="chip" key={r}>
                  <input type="radio" name="role" value={r} />
                  <span>
                    <T v={PAGE.form.roles[r]} />
                  </span>
                </label>
              ))}
            </div>
            {error("role")}
          </fieldset>
          <fieldset data-field>
            <legend>
              <T v={PAGE.form.interest} />
            </legend>
            <div className="chips">
              {EARLY_ACCESS_INTERESTS.map((i) => (
                <label className="chip" key={i}>
                  <input type="checkbox" name="interest" value={i} />
                  <span>
                    <T v={PAGE.form.interests[i]} />
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div data-field>
            <label className="lb" htmlFor="f-msg">
              <T v={PAGE.form.message} />
            </label>
            <input id="f-msg" name="message" type="text" autoComplete="off" maxLength={500} />
          </div>
          <div className="hp" aria-hidden="true">
            <label>
              Website
              <input name="website" type="text" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          {status === "failed" || status === "too_many" ? (
            <p className="err" role="alert">
              <T v={status === "failed" ? PAGE.form.failed : PAGE.form.tooMany} />
            </p>
          ) : null}
          <button className="btn" type="submit" aria-busy={status === "sending"} disabled={status === "sending"}>
            <T v={status === "sending" ? PAGE.form.sending : PAGE.join} />
          </button>
        </div>
      </form>
      <div ref={done} className="done" hidden={status !== "sent"} tabIndex={-1}>
        <p>
          <T v={PAGE.form.done} />
        </p>
        <button className="lnk" type="button" onClick={again}>
          <T v={PAGE.form.again} />
        </button>
      </div>
    </>
  );
}
