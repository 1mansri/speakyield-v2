"use client";

import { useEffect, useRef, useState } from "react";
import type { CropTile } from "@/core/ports/cropCatalog";
import type { Card, TurnResponse } from "@/core/replies/turnResponse";

type ApiError = { error: { code: string; messageHi: string } };
type View = { kind: "idle" } | { kind: "loading"; crop: string } | { kind: "card"; card: Card } | { kind: "error"; messageHi: string };

const OFFLINE_HI = "नेटवर्क नहीं मिल रहा. फिर से दबाइए.";

async function post<T>(url: string, body: unknown): Promise<T | ApiError> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    credentials: "same-origin",
  });
  return (await response.json()) as T | ApiError;
}

const isError = (r: unknown): r is ApiError => typeof r === "object" && r !== null && "error" in r;

/** Set once this phone has started a session, so later visits are not counted as first visits. */
const SEEN_KEY = "sy_seen";

function seenBefore(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

async function startSession(): Promise<unknown> {
  const villageSlug = new URLSearchParams(window.location.search).get("v") ?? undefined;
  const started = await post<{ sessionId: string }>("/api/v1/session", { villageSlug, firstVisit: !seenBefore() });
  if (!isError(started)) {
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Private mode or storage blocked: the visit is still served, only counted as a first visit again.
    }
  }
  return started;
}

/**
 * Made on the phone for each turn. `randomUUID` exists only over HTTPS (and localhost) on newer
 * browsers; `getRandomValues` also works on plain HTTP, e.g. the Docker image on a local network.
 */
function newTurnId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Walking skeleton for Phase 0: tap a crop, see the real price card from the database. */
export function CropPriceButtons({ crops }: { crops: CropTile[] }) {
  const [view, setView] = useState<View>({ kind: "idle" });
  const session = useRef<Promise<unknown> | null>(null);

  // A returning phone already has its session cookie: start a new session only on a first
  // visit, or when the server says the cookie is gone (SESSION_REQUIRED below).
  useEffect(() => {
    if (!seenBefore()) session.current = startSession().catch(() => null);
  }, []);

  async function ask(crop: string) {
    setView({ kind: "loading", crop });
    try {
      const clientTurnId = newTurnId();
      const turn = () => post<TurnResponse>("/api/v1/tap/turn", { clientTurnId, action: "ask_price", payload: { crop } });
      await session.current;
      // A weak signal may drop the first attempt; the retry carries the same clientTurnId.
      let result = await turn().catch(() => turn());
      if (isError(result) && result.error.code === "SESSION_REQUIRED") {
        session.current = startSession();
        await session.current;
        result = await turn();
      }
      setView(isError(result) ? { kind: "error", messageHi: result.error.messageHi } : { kind: "card", card: result.card });
    } catch {
      setView({ kind: "error", messageHi: OFFLINE_HI });
    }
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {crops.map((c) => (
          <button
            key={c.slug}
            type="button"
            data-crop={c.slug}
            onClick={() => ask(c.slug)}
            disabled={view.kind === "loading"}
            className="min-h-14 rounded-xl border-2 border-neutral-800 px-3 text-xl font-semibold active:bg-neutral-200 disabled:opacity-60"
          >
            {c.nameHi}
          </button>
        ))}
      </div>
      <section aria-live="polite" data-testid="answer" className="min-h-40 rounded-xl border p-4">
        {view.kind === "loading" && <p>भाव देख रहे हैं…</p>}
        {view.kind === "error" && <p>{view.messageHi}</p>}
        {view.kind === "card" && <PriceCardView card={view.card} />}
      </section>
    </>
  );
}

function PriceCardView({ card }: { card: Card }) {
  if (card.kind === "no_price") {
    return <p className="text-xl">{card.crop.nameHi} का भाव अभी उपलब्ध नहीं.</p>;
  }
  if (card.kind !== "price") return null;
  return (
    <div data-testid="price-card">
      <p className="text-lg">{card.crop.nameHi}</p>
      <p className="text-5xl font-bold" lang="en">
        ₹{card.priceText} <span className="text-2xl" lang="hi">{card.unitHi}</span>
      </p>
      <p className="mt-2 text-lg" data-testid="price-meta">
        {card.market.nameHi} मंडी · {card.dateLabelHi} ({card.priceDate}) · {card.sourceLabelHi}
      </p>
      {card.staleLabelHi && <p className="mt-1 font-semibold">{card.staleLabelHi}</p>}
    </div>
  );
}
