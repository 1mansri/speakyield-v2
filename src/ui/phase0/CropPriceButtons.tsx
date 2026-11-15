"use client";

import { useEffect, useRef, useState } from "react";
import type { Card, TurnResponse } from "@/core/replies/turnResponse";

type CropTile = { slug: string; nameHi: string };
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

function startSession(): Promise<unknown> {
  const villageSlug = new URLSearchParams(window.location.search).get("v") ?? undefined;
  return post<{ sessionId: string }>("/api/v1/session", { villageSlug, firstVisit: true });
}

/** Walking skeleton for Phase 0: tap a crop, see the real price card from the database. */
export function CropPriceButtons({ crops }: { crops: CropTile[] }) {
  const [view, setView] = useState<View>({ kind: "idle" });
  const session = useRef<Promise<unknown> | null>(null);

  useEffect(() => {
    session.current = startSession().catch(() => null);
  }, []);

  async function ask(crop: string) {
    setView({ kind: "loading", crop });
    const clientTurnId = crypto.randomUUID();
    const turn = () => post<TurnResponse>("/api/v1/tap/turn", { clientTurnId, action: "ask_price", payload: { crop } });
    try {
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
  const unitHi = card.unit === "kg" ? "किलो" : "क्विंटल";
  return (
    <div data-testid="price-card">
      <p className="text-lg">{card.crop.nameHi}</p>
      <p className="text-5xl font-bold" lang="en">
        ₹{Number((card.pricePaise / 100).toFixed(2))} <span className="text-2xl" lang="hi">{unitHi}</span>
      </p>
      <p className="mt-2 text-lg" data-testid="price-meta">
        {card.market.nameHi} मंडी · {card.dateLabelHi} ({card.priceDate}) · {card.sourceLabelHi}
      </p>
      {card.stale && <p className="mt-1 font-semibold">पुराना भाव: {card.ageDays} दिन पहले का</p>}
    </div>
  );
}
