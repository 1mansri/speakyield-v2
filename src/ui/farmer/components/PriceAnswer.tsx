"use client";

import { useEffect, useRef } from "react";
import type { NoPriceCard, PriceCard } from "@/core/replies/turnResponse";
import { cropPhoto } from "@/ui/content/credits";
import { dayMonthHi } from "@/ui/content/dates";
import { CalendarGlyph, PinGlyph, SourceGlyph } from "../call/glyphs";
import { priceLines, rupees } from "../priceText";

/** The price counts up once over 400 ms (docs/03 "Motion"); still under reduced motion. */
function CountUp({ value, text }: { value: number; text: string }) {
  const span = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = span.current;
    if (!el || !Number.isFinite(value) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 400);
      el.textContent = t < 1 ? rupees(Math.round(value * (1 - (1 - t) ** 3))) : text;
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = text;
    };
  }, [value, text]);

  return <span ref={span}>{text}</span>;
}

/** "भगवानपुर (मुज़फ़्फ़रपुर)" reads "भगवानपुर मंडी (मुज़फ़्फ़रपुर)": the market marked, its district after. */
function MarketName({ nameHi }: { nameHi: string }) {
  const at = nameHi.indexOf(" (");
  const place = at === -1 ? nameHi : nameHi.slice(0, at);
  const district = at === -1 ? "" : nameHi.slice(at);
  return (
    <>
      <mark>{place} मंडी</mark>
      {district}
    </>
  );
}

/** Shown while the answer is spoken: not a control ("फिर सुनें" below replays it), just the voice. */
function VoiceBars({ on }: { on: boolean }) {
  return (
    <span className="fa-voicebars" data-on={on ? "true" : "false"} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

/**
 * Screen 5 (D47): the agent's answer as a navy slate, the price written in maize grain, then the same
 * price in the other unit, then market, day and source, each with its drawn mark: every price shows
 * all three (CLAUDE.md rule 4). An old price says so on its own line. With no real price, it says so.
 */
export function PriceAnswer({ card, speaking }: { card: PriceCard | NoPriceCard; speaking: boolean }) {
  const photo = cropPhoto(card.crop.slug);
  const lines = card.kind === "price" ? priceLines(card) : null;
  return (
    <section className="fa-answer" aria-live="polite" data-testid="answer">
      <div className="fa-answer-top">
        <span className="fa-answer-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo && <img src={photo} alt="" width={96} height={96} />}
        </span>
        <p className="fa-crop">{card.crop.nameHi}</p>
        <VoiceBars on={speaking} />
      </div>
      {card.kind === "price" && lines ? (
        <>
          <p className="fa-price" data-testid="price">
            <span className="fa-grain" lang="en">
              ₹<CountUp value={Number(card.priceText)} text={lines.main.amount} />
            </span>{" "}
            <small>{lines.main.unitHi}</small>
          </p>
          <p className="fa-other">{lines.other}</p>
          <dl className="fa-facts" data-testid="price-meta">
            <div>
              <dt>
                <PinGlyph />
                <span className="fa-visually-hidden">मंडी</span>
              </dt>
              <dd>
                <MarketName nameHi={card.market.nameHi} />
              </dd>
            </div>
            <div>
              <dt>
                <CalendarGlyph />
                <span className="fa-visually-hidden">कब</span>
              </dt>
              <dd>
                {dayMonthHi(card.priceDate)} ({card.dateLabelHi})
              </dd>
            </div>
            <div>
              <dt>
                <SourceGlyph />
                <span className="fa-visually-hidden">स्रोत</span>
              </dt>
              <dd>{card.sourceLabelHi}</dd>
            </div>
          </dl>
          {card.staleLabelHi && <p className="fa-stale">{card.staleLabelHi}</p>}
        </>
      ) : (
        <>
          <p className="fa-noprice-title" data-testid="no-price">
            भाव अभी उपलब्ध नहीं
          </p>
          <p className="fa-noprice">किसी मंडी से इसका सही भाव हमारे पास नहीं आया है.</p>
        </>
      )}
    </section>
  );
}
