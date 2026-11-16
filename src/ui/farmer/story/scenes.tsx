/**
 * The four story drawings (docs/03 "Story rules", D40), in the landing page's art: the same farmer,
 * hut, sun and mandi gate, and the buyer. Each scene has one clear action, started by CSS when the
 * scene's cue arrives (farmer.css, `.fa-scene[data-cue]`): the farmer lifts his phone; the thumb
 * presses the red button and the farmer speaks; the price appears as empty digit boxes (a drawing
 * never shows a made-up price, CLAUDE.md rule 4) while he thinks of the mandi he need not walk to;
 * the buyer lifts his phone and the farmer's phone rings. Transform and opacity only.
 */
import { Basket, Buyer, CHUNA, Farmer, Gate, GOBAR, HALDI, Hut, KAJAL, PATTA, Plant, SINDOOR, Sun, Svg } from "../art/parts";

const VIEW = "0 0 360 320";

function Ground() {
  return <ellipse cx="180" cy="312" rx="176" ry="14" fill={GOBAR} />;
}

/** Scene 1: at his door, the farmer lifts his phone; the phone greets him. */
export function SceneHello() {
  return (
    <Svg viewBox={VIEW} label="किसान अपने घर के पास फ़ोन उठाता है, पास में परवल की टोकरी">
      <Ground />
      <Sun x={306} y={58} s={0.5} />
      <Hut x={14} y={308} s={0.6} />
      <Farmer x={196} y={308} arm="phone" armClass="fa-act-lift" />
      <Basket x={312} y={308} s={0.85} />
    </Svg>
  );
}

/** Scene 2: the thumb presses the red button, the ring pulses, the farmer asks aloud. */
export function SceneAsk() {
  return (
    <Svg viewBox={VIEW} label="अंगूठा फ़ोन का लाल बटन दबाता है, किसान बोलकर पूछता है">
      <Ground />
      <Farmer x={74} y={372} s={1.3} mouthClass="fa-act-mouth" />
      <g className="fa-act-waves" transform="translate(118 118)">
        <path d="M0 -10C6 -4 6 6 0 12" />
        <path d="M10 -18C20 -8 20 10 10 20" />
        <path d="M20 -26C34 -12 34 14 20 28" />
      </g>
      <g transform="translate(196 28)">
        <rect x="0" y="0" width="136" height="252" rx="14" fill={KAJAL} />
        <rect x="10" y="22" width="116" height="206" fill={CHUNA} />
        <circle className="fa-act-ring" cx="68" cy="104" r="36" stroke={SINDOOR} strokeWidth="4" />
        <circle cx="68" cy="104" r="30" fill={SINDOOR} />
        <rect x="62" y="88" width="12" height="22" rx="6" fill={CHUNA} stroke="none" />
        <path d="M56 104a12 12 0 0 0 24 0M68 116v8" stroke={CHUNA} />
        {[18, 46, 74, 102].map((x) => (
          <rect key={x} x={x} y="176" width="20" height="20" fill={PATTA} strokeWidth="2" />
        ))}
      </g>
      <g className="fa-act-press">
        <path d="M360 300C330 280 300 236 284 196C278 180 266 152 268 140C270 128 284 128 290 140L306 180L318 168C334 176 352 196 360 214Z" fill={CHUNA} />
        <path d="M270 140C272 134 280 134 284 140" strokeWidth="2" />
      </g>
    </Svg>
  );
}

/** Scene 3: the phone shows where the price goes, with its market and date; he need not walk to the mandi. */
export function ScenePrice() {
  return (
    <Svg viewBox={VIEW} label="फ़ोन पर भाव, मंडी और तारीख़ की जगह; किसान सोचता है कि मंडी जाना नहीं पड़ेगा">
      <Ground />
      <g className="fa-act-think">
        <circle cx="112" cy="104" r="5" fill={CHUNA} />
        <circle cx="124" cy="88" r="8" fill={CHUNA} />
        <path d="M18 56C10 30 40 10 66 20C82 2 122 4 134 22C160 16 178 40 166 60C176 80 150 96 130 86C112 100 74 98 64 86C40 96 10 82 18 56Z" fill={CHUNA} />
        <Gate x={36} y={78} s={0.19} />
      </g>
      <Farmer x={86} y={316} arm="phone" />
      <g transform="translate(196 34)">
        <rect x="0" y="0" width="140" height="252" rx="14" fill={KAJAL} />
        <rect x="10" y="22" width="120" height="208" fill={CHUNA} />
        <g className="fa-act-rise">
          <rect x="20" y="36" width="100" height="70" fill={KAJAL} />
          <text x="30" y="88" fontSize="40" fill={HALDI} stroke="none" fontFamily="var(--font-display)">
            ₹
          </text>
          <rect x="60" y="54" width="22" height="36" stroke={HALDI} strokeWidth="2.5" strokeDasharray="5 4" />
          <rect x="88" y="54" width="22" height="36" stroke={HALDI} strokeWidth="2.5" strokeDasharray="5 4" />
        </g>
        <g className="fa-act-rows" fontSize="15" fill={KAJAL} stroke="none" fontFamily="var(--font-body)" fontWeight="700">
          <text x="20" y="140">मंडी</text>
          <path d="M66 142H120" stroke={KAJAL} strokeWidth="2" />
          <text x="20" y="178">तारीख़</text>
          <path d="M72 180H120" stroke={KAJAL} strokeWidth="2" />
        </g>
      </g>
    </Svg>
  );
}

/** Scene 4: the buyer lifts his phone, the call crosses, the farmer's phone rings. */
export function SceneBuyer() {
  return (
    <Svg viewBox={VIEW} label="ख़रीदार फ़ोन करता है और किसान का फ़ोन बजता है">
      <Ground />
      <Plant x={176} y={306} s={0.7} />
      <g className="fa-act-call" fill={SINDOOR} stroke="none">
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={238 - i * 30} cy={110 - Math.sin((i / 4) * Math.PI) * 26} r="5" style={{ ["--i" as string]: i }} />
        ))}
      </g>
      <Farmer x={70} y={308} arm="ear" armClass="fa-act-shake" />
      <g className="fa-act-ringwaves" transform="translate(104 128)">
        <path d="M0 -12C8 -6 8 6 0 12" />
        <path d="M10 -20C22 -10 22 10 10 20" />
      </g>
      <Buyer x={286} y={308} armClass="fa-act-lift" />
      <Basket x={340} y={308} s={0.6} />
    </Svg>
  );
}

export const SCENES = [SceneHello, SceneAsk, ScenePrice, SceneBuyer] as const;

/** Which side of each scene the farmer's phone is on: the app's voice bubble points there. */
export const PHONE_SIDE = ["right", "right", "right", "left"] as const;
