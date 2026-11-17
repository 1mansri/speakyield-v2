import { container } from "@/composition/container";
import { config } from "@/composition/config";
import type { MandiComparison } from "@/core/usecases/compareMandis";
import { CROP_EN, PAGE } from "./content";
import { dateEn, dateHi } from "./LiveStep";
import { T, Words } from "./T";

/**
 * The grain stage's fourth step (D44): the same crop's newest price at each mandi near the village,
 * from the same database as the app, each bar with its own date. The grain draws one bar per mandi
 * (`.bars li[data-value]`). Streams in after the page, waits at most `livePriceTimeoutMs`.
 */

function within<T>(work: Promise<T>, ms: number): Promise<T> {
  return Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
}

const shortHi = (iso: string) => dateHi(iso).slice(0, 5);
const shortEn = (iso: string) => dateEn(iso).split(" ").slice(0, 2).join(" ");

/** "Bhagwanpur Mandi, Muzaffarpur" → ["Bhagwanpur Mandi", ", Muzaffarpur"]: the district part drops on a phone. */
function split(name: string): [string, string] {
  const at = name.search(/,| \(/);
  return at > 0 ? [name.slice(0, at), name.slice(at)] : [name, ""];
}

function MarketName({ hi, en }: { hi: string; en: string }) {
  const [h, hd] = split(hi);
  const [e, ed] = split(en);
  return (
    <span className="mn">
      <span className="t-hi" lang="hi">
        {h}
        {hd ? <span className="dist">{hd}</span> : null}
      </span>
      <span className="t-en" lang="en">
        {e}
        {ed ? <span className="dist">{ed}</span> : null}
      </span>
    </span>
  );
}

function Body({ crop, empty }: { crop: { hi: string; en: string } | null; empty: boolean }) {
  return (
    <div className="cap-body">
      <h2 className="big">
        <Words v={PAGE.compare.title} />
      </h2>
      {empty ? (
        <p className="line">
          <T v={PAGE.compare.none} />
        </p>
      ) : null}
      {crop ? (
        <p className="note">
          <T v={{ hi: `${crop.hi}, ${PAGE.compare.note.hi}`, en: `${crop.en}, ${PAGE.compare.note.en}` }} />
        </p>
      ) : null}
    </div>
  );
}

export function CompareWaiting() {
  return <Body crop={null} empty={false} />;
}

export async function CompareStep() {
  let found: MandiComparison = null;
  try {
    found = await within(container.landingCompare(), config.landing.livePriceTimeoutMs);
  } catch (error) {
    container.logger.error("landing: mandi comparison unavailable", { error: error instanceof Error ? error.message : "unknown" });
  }
  const mandis = found?.mandis ?? [];
  const crop = found ? { hi: found.crop.nameHi, en: CROP_EN[found.crop.slug] ?? found.crop.slug } : null;
  return (
    <>
      <ul className="bars">
        {mandis.map((m) => (
          <li key={m.market.slug} data-value={m.rupees}>
            <MarketName hi={m.market.nameHi} en={m.market.nameEn} />
            <b>₹{m.priceText}</b>
            <small>
              <T v={{ hi: shortHi(m.priceDate), en: shortEn(m.priceDate) }} />
            </small>
          </li>
        ))}
      </ul>
      <Body crop={crop} empty={mandis.length === 0} />
    </>
  );
}
