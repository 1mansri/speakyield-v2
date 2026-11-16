import { container } from "@/composition/container";
import { config } from "@/composition/config";
import type { CropTile as Crop } from "@/core/ports/cropCatalog";
import type { LivePrice } from "@/core/usecases/livePrice";
import { PriceAnswer } from "@/ui/farmer/components/PriceAnswer";
import { AskScreen } from "./AppScreens";
import { LIVE } from "./content";

/**
 * The two parts of the page that read the database (docs/10 sections 5a and 6). Each waits at most
 * `livePriceTimeoutMs` and then says plainly that the data could not be loaded; neither ever shows
 * a sample price (CLAUDE.md rule 4). They stream in after the rest of the page.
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

function ageEn(days: number): string {
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

export async function AskScreenLive() {
  let crops: Crop[] = [];
  try {
    crops = await within(container.crops(), config.landing.livePriceTimeoutMs);
  } catch (error) {
    container.logger.error("landing: crop list unavailable", { error: error instanceof Error ? error.message : "unknown" });
  }
  return (
    <div className="lp-phone">
      <AskScreen crops={crops} />
    </div>
  );
}

export async function LivePriceNow() {
  let live: LivePrice | null = null;
  try {
    live = await within(container.landingPrice(), config.landing.livePriceTimeoutMs);
  } catch (error) {
    container.logger.error("landing: live price unavailable", { error: error instanceof Error ? error.message : "unknown" });
  }

  if (!live || live.kind === "unknown_crop") {
    return (
      <div className="lp-live">
        <div className="lp-live__text">
          <p className="lp-live__lead">The price could not be loaded just now. Nothing is shown in its place, because the app never shows a made up price.</p>
          <p>
            <a className="lp-btn" href="/app">
              Ask for a price in the app
            </a>
          </p>
        </div>
      </div>
    );
  }

  const card = live.card;
  return (
    <div className="lp-live">
      <div className="lp-phone lp-phone--answer">
        <div className="farmer lp-appscreen" lang="hi">
          <PriceAnswer card={card} />
        </div>
      </div>
      <div className="lp-live__text">
        {live.kind === "price" ? (
          <>
            <p className="lp-live__lead">
              This is the price the app gives a farmer in {LIVE.villageEn} who asks about {LIVE.cropEn} right now, read from the same database the app uses.
            </p>
            <p className="lp-live__price">
              ₹{card.kind === "price" ? card.priceText : ""} <span>{card.kind === "price" ? LIVE.unitEn[card.unit] : ""}</span>
            </p>
            <dl className="lp-facts">
              <div>
                <dt>Market</dt>
                <dd>{live.marketNameEn}</dd>
              </div>
              <div>
                <dt>Price date</dt>
                <dd>
                  {card.kind === "price" ? `${dateEn(card.priceDate)}, ${ageEn(card.ageDays)}` : ""}
                </dd>
              </div>
              <div>
                <dt>Source</dt>
                <dd>{card.kind === "price" ? LIVE.sourceEn[card.source] : ""}</dd>
              </div>
            </dl>
            <p className="lp-live__note">
              {card.kind === "price" && card.stale
                ? `No market near ${LIVE.villageEn} has reported a newer price, so the app tells the farmer that this one is ${card.ageDays} days old.`
                : `The app gives the nearest market that reported a price in the last ${config.staleAfterDays} days.`}
            </p>
          </>
        ) : (
          <p className="lp-live__lead">
            No market linked to {LIVE.villageEn} has reported a {LIVE.cropEn} price. The app says so to the farmer, as shown, instead of guessing.
          </p>
        )}
      </div>
    </div>
  );
}
