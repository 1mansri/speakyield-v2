"use client";

import { useEffect, useRef } from "react";
import type { NoPriceCard, PriceCard } from "@/core/replies/turnResponse";
import { cropPhoto } from "@/ui/content/credits";

/** The price counts up once over 400 ms (docs/03 "Motion"); still under reduced motion. */
function CountUp({ text }: { text: string }) {
  const span = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const target = Number(text);
    const el = span.current;
    if (!el || !Number.isInteger(target) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 400);
      el.textContent = String(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = text;
    };
  }, [text]);

  return <span ref={span}>{text}</span>;
}

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
};

/**
 * Screen 5: photo, the price huge in Latin digits, then market, day and source as ruled rows of a
 * survey form (every price shows all three, CLAUDE.md rule 4). Old prices say so in red.
 */
export function PriceAnswer({ card }: { card: PriceCard | NoPriceCard }) {
  const photo = cropPhoto(card.crop.slug);
  return (
    <section className="fa-answer" aria-live="polite" data-testid="answer">
      <div className="fa-answer-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo && <img src={photo} alt="" width={88} height={88} />}
        <div>
          <p className="fa-crop">{card.crop.nameHi}</p>
          {card.kind === "price" ? (
            <p className="fa-price" lang="en" data-testid="price" aria-label={`₹${card.priceText} ${card.unitHi}`}>
              ₹<CountUp text={card.priceText} />
              <small lang="hi">{card.unitHi}</small>
            </p>
          ) : (
            <p className="fa-crop" data-testid="no-price">
              भाव अभी उपलब्ध नहीं
            </p>
          )}
        </div>
      </div>
      {card.kind === "price" ? (
        <>
          <dl className="fa-facts" data-testid="price-meta">
            <div>
              <dt>मंडी</dt>
              <dd>{card.market.nameHi}</dd>
            </div>
            <div>
              <dt>कब</dt>
              <dd>
                {card.dateLabelHi} <span lang="en">({formatDate(card.priceDate)})</span>
              </dd>
            </div>
            <div>
              <dt>स्रोत</dt>
              <dd>{card.sourceLabelHi}</dd>
            </div>
          </dl>
          {card.staleLabelHi && <p className="fa-stale" style={{ margin: 0 }}>{card.staleLabelHi}</p>}
        </>
      ) : (
        <p className="fa-noprice" style={{ margin: 0 }}>
          किसी मंडी से इसका सही भाव हमारे पास नहीं आया है.
        </p>
      )}
    </section>
  );
}
