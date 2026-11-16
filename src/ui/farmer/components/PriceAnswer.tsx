"use client";

import { useEffect, useRef } from "react";
import type { NoPriceCard, PriceCard } from "@/core/replies/turnResponse";
import { cropPhoto } from "@/ui/content/credits";
import { StateArt } from "../art/StateArt";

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
 * Screen 5: the landing page's price slate (kajal ground, haldi digits in Yatra One) with the crop
 * photograph in the stamp frame, then market, day and source as three ruled rows: every price shows
 * all three (CLAUDE.md rule 4). An old price says so on its own row.
 */
export function PriceAnswer({ card }: { card: PriceCard | NoPriceCard }) {
  const photo = cropPhoto(card.crop.slug);
  return (
    <section className="fa-answer" aria-live="polite" data-testid="answer">
      <div className="fa-slate">
        <div className="fa-slate-text">
          <p className="fa-crop">{card.crop.nameHi}</p>
          {card.kind === "price" ? (
            <p
              className="fa-price"
              lang="en"
              data-testid="price"
              aria-label={`₹${card.priceText} ${card.unitHi}`}
              style={{ ["--n" as string]: card.priceText.length + 1 }}
            >
              <span className="fa-price-num">
                ₹<CountUp text={card.priceText} />
              </span>
              <small lang="hi">{card.unitHi}</small>
            </p>
          ) : (
            <p className="fa-noprice-title" data-testid="no-price">
              भाव अभी उपलब्ध नहीं
            </p>
          )}
        </div>
        {photo && (
          <figure className="fa-stamp">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="" width={192} height={192} />
          </figure>
        )}
      </div>
      {card.kind === "price" ? (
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
      ) : (
        <p className="fa-noprice">
          <StateArt mood="puzzled" className="fa-noprice-art" />
          <span>किसी मंडी से इसका सही भाव हमारे पास नहीं आया है.</span>
        </p>
      )}
      {card.kind === "price" && card.staleLabelHi && <p className="fa-stale">{card.staleLabelHi}</p>}
    </section>
  );
}
