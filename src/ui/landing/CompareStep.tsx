import { container } from "@/composition/container";
import { config } from "@/composition/config";
import type { MandiComparison } from "@/core/usecases/compareMandis";
import { CROP_EN, PAGE, type Both } from "./content";
import { dateEn, dateHi } from "@/ui/content/dates";
import { T, Words } from "./T";

/**
 * The grain stage's fourth step (D44, D46): one crop's price at each mandi near the village on the
 * same day, from the same database as the app; the crop, unit, day and source are said once, under
 * the bars. When no two mandis reported one crop on one day, the step says so. The grain draws one bar per mandi
 * (`.bars li[data-value]`). Streams in after the page, waits at most `livePriceTimeoutMs`.
 */

function within<T>(work: Promise<T>, ms: number): Promise<T> {
  return Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
}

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

type Found = NonNullable<MandiComparison>;

/** "Cauliflower, ₹ a kg, 12 Nov 2026, Agmarknet": the one crop, unit, day and source of every bar. */
function note(found: Found): Both {
  const c = PAGE.compare;
  const unit = c.unit[found.crop.unit];
  const en = CROP_EN[found.crop.slug] ?? found.crop.slug;
  return {
    hi: `${found.crop.nameHi}, ${unit.hi}, ${dateHi(found.priceDate)}, ${c.source.hi}`,
    en: `${en}, ${unit.en}, ${dateEn(found.priceDate)}, ${c.source.en}`,
  };
}

function Body({ found, failed }: { found: Found | null; failed: boolean }) {
  return (
    <div className="cap-body">
      <h2 className="big">
        <Words v={PAGE.compare.title} />
      </h2>
      {found ? (
        <p className="note">
          <T v={note(found)} />
        </p>
      ) : failed ? (
        <p className="line">
          <T v={PAGE.compare.none} />
        </p>
      ) : null}
    </div>
  );
}

export function CompareWaiting() {
  return <Body found={null} failed={false} />;
}

export async function CompareStep() {
  let found: MandiComparison = null;
  try {
    found = await within(container.landingCompare(), config.landing.livePriceTimeoutMs);
  } catch (error) {
    container.logger.error("landing: mandi comparison unavailable", { error: error instanceof Error ? error.message : "unknown" });
  }
  return (
    <>
      <ul className="bars">
        {(found?.mandis ?? []).map((m) => (
          <li key={m.market.slug} data-value={m.rupees}>
            <MarketName hi={m.market.nameHi} en={m.market.nameEn} />
            <b>₹{m.priceText}</b>
          </li>
        ))}
      </ul>
      <Body found={found} failed={!found} />
    </>
  );
}
