import { container } from "@/composition/container";
import { config } from "@/composition/config";
import type { LivePrice } from "@/core/usecases/livePrice";
import { CROP_EN, PAGE, SOURCE_EN, UNIT_EN } from "./content";
import { T } from "./T";

/**
 * The grain stage's third step (docs/10, D44): the price the app gives a farmer in the default
 * village right now, read from the same database, with market, date and source. It streams in after
 * the page; it waits at most `livePriceTimeoutMs`, and then says plainly that no price is shown,
 * never a sample (CLAUDE.md rule 4). `data-live-price` is what the grain draws.
 */

function within<T>(work: Promise<T>, ms: number): Promise<T> {
  return Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "15 Nov 2026" from an ISO date. */
export function dateEn(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

/** "15 नवंबर 2026" from an ISO date: the month in words, as people say it. */
export function dateHi(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS_HI[Number(m) - 1]} ${y}`;
}

function ageEn(days: number): string {
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

const appLink = (
  <a className="lnk" href="/app">
    <T v={PAGE.openApp} />
  </a>
);

/** Shown until the price arrives: the step's frame, with no number in it. */
export function LiveWaiting() {
  return (
    <div className="cap-body" aria-busy="true" data-live-price="?">
      <p className="live">
        <i />
        <T v={PAGE.live.tag} />
      </p>
      {appLink}
    </div>
  );
}

export async function LiveStep() {
  let live: LivePrice | null = null;
  try {
    live = await within(container.landingPrice(), config.landing.livePriceTimeoutMs);
  } catch (error) {
    container.logger.error("landing: live price unavailable", { error: error instanceof Error ? error.message : "unknown" });
  }

  if (!live || live.kind !== "price" || live.card.kind !== "price") {
    const reason = live && live.kind === "no_price" ? PAGE.live.noReport : PAGE.live.none;
    return (
      <>
        <div className="fb" data-kind="side" aria-hidden="true">
          ?
        </div>
        <div className="cap-body" data-live-price="?">
          <p className="live">
            <i />
            <T v={PAGE.live.tag} />
          </p>
          <h2 className="line">
            <T v={reason} />
          </h2>
          {appLink}
        </div>
      </>
    );
  }

  const card = live.card;
  const price = `₹${card.priceText}`;
  const crop = { hi: card.crop.nameHi, en: CROP_EN[card.crop.slug] ?? card.crop.slug };
  return (
    <>
      <div className="fb" data-kind="side" aria-hidden="true">
        {price}
      </div>
      <div className="cap-body" data-live-price={price}>
        <p className="live">
          <i />
          <T v={PAGE.live.tag} />
        </p>
        <h2 className="big ask">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="8.5" y="2.5" width="7" height="12.5" rx="3.5" />
            <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21.5h7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <T v={{ hi: `“${crop.hi} का भाव?”`, en: `“${crop.en} price?”` }} />
        </h2>
        <dl className="rows">
          <div>
            <dt>
              <T v={PAGE.live.price} />
            </dt>
            <dd>
              <T v={{ hi: `${price} ${PAGE.live.perUnit[card.unit]}`, en: `${price} ${UNIT_EN[card.unit]}` }} />
            </dd>
          </div>
          <div>
            <dt>
              <T v={PAGE.live.market} />
            </dt>
            <dd>
              <T v={{ hi: card.market.nameHi, en: live.marketNameEn }} />
            </dd>
          </div>
          <div>
            <dt>
              <T v={PAGE.live.date} />
            </dt>
            <dd>
              <T v={{ hi: `${dateHi(card.priceDate)}, ${card.dateLabelHi}`, en: `${dateEn(card.priceDate)}, ${ageEn(card.ageDays)}` }} />
            </dd>
          </div>
          <div>
            <dt>
              <T v={PAGE.live.source} />
            </dt>
            <dd>
              <T v={{ hi: card.sourceLabelHi, en: SOURCE_EN[card.source] }} />
            </dd>
          </div>
        </dl>
        {appLink}
      </div>
    </>
  );
}
