import type { ReactNode } from "react";
import { Cart, Frieze } from "./art/Frieze";
import { StopCart, StopFarmer, StopGate, StopSold } from "./art/StopArt";
import { ROAD } from "./content";
import { RoadMotion } from "./RoadMotion";

/**
 * Section 3, the road (docs/10 "The story, stop by stop"): the approved reference's seven stops,
 * slate and frieze, rendered on the server so every word is in the HTML (docs/12 §2). RoadMotion
 * adds the scrubbed journey when JavaScript, motion and a tall enough screen allow; otherwise this
 * is the stacked list of stops with the whole frieze in a side-scrolling strip (docs/10 "Fallback").
 * The km 3 and km 9 stops are storytelling stops, not where those farmers live (docs/10). The farmers
 * are not named until their consent to it is recorded (docs/10 "People").
 */
function Stop(props: { km: string; kmHi?: boolean; place: string; art?: ReactNode; children: ReactNode; on?: boolean }) {
  return (
    <li className={props.on ? "lp-stop is-on" : "lp-stop"}>
      {props.art && (
        <figure className="lp-frame lp-stop__art" aria-hidden="true">
          {props.art}
        </figure>
      )}
      <div>
        <p className="lp-stop__km">
          <span className="lp-msbadge" lang={props.kmHi ? "hi" : undefined}>
            {props.km}
          </span>
          {props.place}
        </p>
        {props.children}
      </div>
    </li>
  );
}

export function Road() {
  const s = ROAD.slate;
  return (
    <RoadMotion label={ROAD.label} next={[...ROAD.next]} miles={ROAD.miles.map((m) => ({ ...m }))} skipTo="problem">
      <div className="lp-upper">
        <ol className="lp-stops">
          <Stop km="km 0" place="Malti village, Samastipur" art={<StopFarmer />} on>
            <h2 lang="hi" className="lp-stop__hi">
              बारह किलोमीटर
            </h2>
            <p className="lp-stop__lede">Twelve kilometres to learn one number.</p>
            <p>A farmer in Malti with 2 bigha of land loads his parwal for the Bazar Samiti in Samastipur, 12 km away. He does not know today&rsquo;s price.</p>
          </Stop>
          <Stop km="km 3" place="On the road" art={<StopCart />}>
            <h2>The fare is already running.</h2>
            <p>A round trip to the mandi costs ₹100–200, spent before anyone knows what the crop will fetch.</p>
            <p>Another farmer from Malti takes this road with cauliflower from 2.5 bigha. He sold it at ₹15 a kg.</p>
          </Stop>
          <Stop km="km 6" place="Halfway">
            <h2>Still no rate.</h2>
            <p>He learns the day&rsquo;s rate by reaching the mandi and asking a trader, or from a neighbour who has just come back from it.</p>
          </Stop>
          <Stop km="km 9" place="Nearly there" art={<StopGate />}>
            <h2>Everyone is headed for the same gate.</h2>
            <p>A farmer from Karua with 4 bigha sold her okra at ₹20 a kg, at this one market.</p>
            <p>All three farmers we interviewed in Samastipur sell at this mandi.</p>
          </Stop>
          <Stop km="km 12" place="Bazar Samiti, Samastipur" art={<StopSold />}>
            <h2>₹20 a kg. Now he knows.</h2>
            <p>The price reaches him only here, with the parwal already at the gate. He sells at ₹20 a kg.</p>
            <blockquote lang="hi">
              &ldquo;उचित दाम नहीं मिल पाता है।&rdquo;
              <span lang="en">&ldquo;We don&rsquo;t get a fair price.&rdquo; A farmer in Malti</span>
            </blockquote>
          </Stop>
          <Stop km="बिक्री के बाद" kmHi place="After the sale">
            <h2>Then he hears of a better price.</h2>
            <p>Word of a better rate at another market comes too late. The crop is sold, the fare is paid, and the road home is the same 12 km.</p>
          </Stop>
          <Stop km="km 0" place="Back at his door">
            <h2>Fold the road.</h2>
            <p>Today SpeakYield brings that answer to km 0. He can ask on his phone, in Hindi, and hear today&rsquo;s price with its market, date and source before he loads anything.</p>
          </Stop>
        </ol>

        <aside className="lp-slate" aria-hidden="true">
          <p className="lp-slate__lab">
            <span lang="hi">{s.labelHi}</span>
            <span>{s.label}</span>
          </p>
          <p className="lp-slate__val">
            <span className="s-unknown">₹ ??</span>
            <span className="s-known">₹20</span>
            <span className="s-voice" lang="hi">
              बोलिए
            </span>
          </p>
          <p className="lp-slate__note">
            <span className="n-unknown">{s.notes.unknown}</span>
            <span className="n-known">{s.notes.known}</span>
            <span className="n-late">{s.notes.late}</span>
            <span className="n-voice">{s.notes.voice}</span>
          </p>
          <div className="lp-meter">
            <span lang="hi">{s.meterHi}</span>
            <b>{s.meter}</b>
            <span className="lp-meter__bar">
              <i data-meter />
            </span>
          </div>
        </aside>
      </div>

      <div className="lp-band">
        <div className="lp-strip" />
        <div className="lp-art" data-art tabIndex={0} role="region" aria-label="The road from Malti to the mandi, drawn as a frieze. Scroll sideways to see all of it.">
          <Frieze />
          <Cart />
        </div>
        <div className="lp-strip" />
      </div>
    </RoadMotion>
  );
}
