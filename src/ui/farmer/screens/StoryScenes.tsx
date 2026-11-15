/**
 * The four story drawings (docs/03 screen 13, D30): ink outlines on paper, the red button exactly as
 * on the home screen, recognisable people, phone and vegetables. One CSS movement per scene: the
 * thumb presses, the ring pulses, the price rises into place, the phone rings. Scene 3 draws the
 * price as empty digit boxes: a drawing must never show a made-up price (CLAUDE.md rule 4).
 */

const INK = "#2A211A";
const RED = "#B5301A";
const GREEN = "#2F6B3A";
const CARD = "#FBF8F0";
const PAPER = "#F1EBDA";
const SKIN = "#C68B5E";

const line = { stroke: INK, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function Parwal({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <ellipse cx="0" cy="0" rx="22" ry="9" fill={GREEN} {...line} />
      <path d="M-14 -3 Q0 -6 14 -3 M-14 3 Q0 6 14 3" stroke={CARD} strokeWidth="2" fill="none" />
    </g>
  );
}

/** A farmer: head with a gamchha, moustache, kurta. */
function Farmer({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-46 170 L-36 70 Q0 52 36 70 L46 170 Z" fill={CARD} {...line} />
      <path d="M-8 62 L0 80 L8 62" fill="none" {...line} />
      <circle cx="0" cy="22" r="26" fill={SKIN} {...line} />
      <path d="M-27 14 Q0 -22 27 14 Q14 2 0 4 Q-14 2 -27 14 Z" fill={RED} {...line} />
      <path d="M27 12 q12 4 10 18" fill="none" stroke={RED} strokeWidth="6" strokeLinecap="round" />
      <circle cx="-9" cy="22" r="2.5" fill={INK} />
      <circle cx="9" cy="22" r="2.5" fill={INK} />
      <path d="M-11 31 Q-5 28 0 31 Q5 28 11 31" fill="none" {...line} />
      <path d="M-7 37 Q0 42 7 37" fill="none" {...line} />
    </g>
  );
}

function Phone({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children?: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="0" width={w} height={h} rx="10" fill={INK} />
      <rect x="5" y="12" width={w - 10} height={h - 24} rx="3" fill={PAPER} />
      {children}
    </g>
  );
}

export function SceneHello() {
  return (
    <svg viewBox="0 0 320 300" role="img" aria-label="एक किसान फ़ोन पकड़े हुए, पास में परवल की टोकरी">
      <path d="M0 262 H320" {...line} />
      <Farmer x={118} y={92} />
      <path d="M150 170 Q180 158 190 136" fill="none" {...line} strokeWidth={10} stroke={SKIN} />
      <Phone x={178} y={104} w={34} h={60}>
        <circle cx="17" cy="30" r="9" fill={RED} />
      </Phone>
      <path d="M222 262 L232 214 H300 L310 262 Z" fill="#D9C7A2" {...line} />
      <path d="M232 226 H300 M228 244 H304" stroke={INK} strokeWidth="2" />
      <Parwal x={252} y={208} r={-12} />
      <Parwal x={282} y={206} r={10} />
      <Parwal x={268} y={196} r={-2} />
    </svg>
  );
}

export function SceneAsk() {
  return (
    <svg viewBox="0 0 320 300" role="img" aria-label="अंगूठा लाल बटन दबा रहा है">
      <Phone x={95} y={20} w={130} h={250}>
        <circle className="sc-ring" cx="65" cy="140" r="34" fill="none" stroke={RED} strokeWidth="3" />
        <circle cx="65" cy="140" r="30" fill={RED} />
        <rect x="58" y="124" width="14" height="24" rx="7" fill="#fff" />
        <path d="M52 140 a13 13 0 0 0 26 0 M65 153 v7" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="18" y="200" width="22" height="22" fill={GREEN} stroke={INK} strokeWidth="2" />
        <rect x="46" y="200" width="22" height="22" fill={GREEN} stroke={INK} strokeWidth="2" />
        <rect x="74" y="200" width="22" height="22" fill="#E9E1C8" stroke={INK} strokeWidth="2" />
        <rect x="102" y="200" width="10" height="22" fill="#C9A15A" stroke={INK} strokeWidth="2" />
      </Phone>
      <g className="sc-press">
        <path d="M206 300 L178 196 Q172 176 188 172 Q202 170 206 188 L214 216 L250 214 Q270 216 272 240 L276 300 Z" fill={SKIN} {...line} />
        <path d="M181 184 Q190 178 198 184" fill="none" stroke={INK} strokeWidth="2" />
      </g>
      <path d="M12 40 H96 V86 H44 L30 100 V86 H12 Z" fill={CARD} {...line} />
      <text x="54" y="70" textAnchor="middle" fontSize="22" fontWeight="700" fill={INK}>
        भाव?
      </text>
    </svg>
  );
}

export function ScenePrice() {
  return (
    <svg viewBox="0 0 320 300" role="img" aria-label="फ़ोन पर मंडी का भाव, मंडी के नाम और तारीख़ के साथ">
      <Phone x={70} y={14} w={180} h={272}>
        <g className="sc-rise">
          <rect x="16" y="34" width="148" height="196" rx="4" fill={CARD} stroke={INK} strokeWidth="2" />
          <rect x="26" y="46" width="44" height="44" fill={GREEN} stroke={INK} strokeWidth="2" />
          <Parwal x={48} y={68} r={-20} />
          <text x="80" y="88" fontSize="34" fontWeight="800" fill={INK}>
            ₹
          </text>
          <rect x="104" y="60" width="20" height="30" fill="none" stroke={INK} strokeWidth="2" strokeDasharray="4 3" />
          <rect x="130" y="60" width="20" height="30" fill="none" stroke={INK} strokeWidth="2" strokeDasharray="4 3" />
          <path d="M16 106 H164" stroke={INK} strokeWidth="2" />
          <text x="26" y="134" fontSize="17" fill="#6B625A">
            मंडी
          </text>
          <rect x="70" y="122" width="80" height="12" rx="2" fill={INK} opacity="0.75" />
          <path d="M16 150 H164" stroke={INK} strokeWidth="1" opacity="0.3" />
          <text x="26" y="176" fontSize="17" fill="#6B625A">
            तारीख़
          </text>
          <rect x="84" y="164" width="56" height="12" rx="2" fill={INK} opacity="0.75" />
          <path d="M16 192 H164" stroke={INK} strokeWidth="1" opacity="0.3" />
          <rect x="26" y="204" width="100" height="10" rx="2" fill={INK} opacity="0.4" />
        </g>
      </Phone>
    </svg>
  );
}

export function SceneBuyer() {
  return (
    <svg viewBox="0 0 320 300" role="img" aria-label="ख़रीदार फ़ोन कर रहा है और किसान का फ़ोन बज रहा है">
      <path d="M0 262 H320" {...line} />
      <g transform="translate(78 96)">
        <path d="M-42 166 L-32 70 Q0 54 32 70 L42 166 Z" fill="#D9C7A2" {...line} />
        <circle cx="0" cy="22" r="26" fill={SKIN} {...line} />
        <path d="M-27 12 Q0 -16 27 12 Z" fill={INK} />
        <path d="M-30 12 H34" {...line} />
        <circle cx="-9" cy="24" r="2.5" fill={INK} />
        <circle cx="9" cy="24" r="2.5" fill={INK} />
        <path d="M-7 36 Q0 41 7 36" fill="none" {...line} />
        <path d="M20 84 Q38 60 28 34" fill="none" stroke={SKIN} strokeWidth="10" strokeLinecap="round" />
        <rect x="24" y="14" width="14" height="30" rx="4" fill={INK} />
      </g>
      <g className="sc-wave" stroke={RED} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M130 96 q10 10 0 20" />
        <path d="M142 88 q16 18 0 36" />
      </g>
      <g className="sc-shake">
        <Phone x={196} y={60} w={78} h={140}>
          <circle cx="39" cy="62" r="20" fill={GREEN} />
          <path d="M31 58 q8 -10 16 0 l-4 4 q-4 -4 -8 0 Z" fill="#fff" />
          <rect x="17" y="94" width="44" height="10" rx="2" fill={INK} opacity="0.5" />
        </Phone>
      </g>
      <g stroke={RED} strokeWidth="3" fill="none" strokeLinecap="round" className="sc-wave">
        <path d="M184 120 q-10 10 0 20" />
        <path d="M286 120 q10 10 0 20" />
      </g>
    </svg>
  );
}

export const SCENES = [SceneHello, SceneAsk, ScenePrice, SceneBuyer] as const;
