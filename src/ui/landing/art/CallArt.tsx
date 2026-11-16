/**
 * The phone call we are building (D42, docs/10 section 5), drawn step by step with the farmer app's
 * own characters (src/ui/farmer/art/parts.tsx): the farmer, the buyer, the mandi gate, the sun.
 * The sun with a face stands for the agent: it is the shape of the बोलिए button. The drawings show
 * no prices (CLAUDE.md rule 4): a slate shows empty digit boxes, ranked buyers are bars.
 * Line groups carry `lp-ink` so CSS can draw them in when the section is first seen.
 */
import { Basket, Buyer, CHUNA, Farmer, GOBAR, Gate, HALDI, KAJAL, PATTA, Plant, SINDOOR, Sun, Svg } from "@/ui/farmer/art/parts";

const VIEW = "0 0 240 200";

function Ground() {
  return <ellipse cx="120" cy="192" rx="116" ry="8" fill={GOBAR} />;
}

/** Sound leaving a phone: three arcs. */
function Waves({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} strokeWidth="2.5">
      <path d="M0 -8C5 -4 5 4 0 8" />
      <path d="M8 -14C16 -7 16 7 8 14" />
      <path d="M16 -20C27 -10 27 10 16 20" />
    </g>
  );
}

/** A dotted line for a call travelling between two points. */
function Line({ d }: { d: string }) {
  return <path d={d} stroke={SINDOOR} strokeWidth="3" strokeDasharray="2 8" />;
}

function Bubble({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0H92V38H30L18 50L20 38H0Z" fill={CHUNA} strokeWidth="2.5" />
      <text x="46" y="27" textAnchor="middle" fontSize="18" fill={KAJAL} stroke="none" fontFamily="var(--font-display)">
        {text}
      </text>
    </g>
  );
}

/** 1. The farmer calls from any phone. */
export function CallFromAnyPhone() {
  return (
    <Svg viewBox={VIEW}>
      <Ground />
      <Plant x={200} y={190} s={0.7} />
      <g className="lp-ink">
        <Farmer x={92} y={190} s={0.78} arm="ear" />
      </g>
      <Waves x={134} y={44} />
    </Svg>
  );
}

/** 2. The agent knows the number and greets the farmer by name. */
export function GreetedByName() {
  return (
    <Svg viewBox={VIEW}>
      <Ground />
      <g className="lp-ink">
        <Farmer x={62} y={190} s={0.74} arm="ear" />
      </g>
      <Sun x={192} y={150} s={0.62} />
      <Bubble x={120} y={34} text="नमस्ते जी" />
    </Svg>
  );
}

/** 3. It checks live mandi prices: the slate, digits still unknown, and the gate it reads from. */
export function LivePrices() {
  return (
    <Svg viewBox={VIEW}>
      <Ground />
      <g className="lp-ink">
        <Gate x={14} y={188} s={0.2} />
      </g>
      <g transform="translate(108 20)">
        <rect x="0" y="0" width="118" height="80" fill={KAJAL} />
        <rect x="-5" y="-5" width="128" height="90" stroke={KAJAL} strokeWidth="2.5" />
        <text x="10" y="56" fontSize="38" fill={HALDI} stroke="none" fontFamily="var(--font-display)">
          ₹
        </text>
        {[42, 66, 90].map((x) => (
          <rect key={x} x={x} y="22" width="16" height="36" stroke={HALDI} strokeWidth="2.5" strokeDasharray="5 4" />
        ))}
      </g>
      <path d="M78 118C96 112 112 104 124 98" stroke={SINDOOR} strokeWidth="3" strokeDasharray="2 8" />
    </Svg>
  );
}

/** 4. It works out which verified buyer leaves the most money: the tallest bar gets the tick. */
export function BestBuyer() {
  const bars = [
    { x: 30, h: 70, fill: CHUNA },
    { x: 96, h: 128, fill: PATTA },
    { x: 162, h: 96, fill: CHUNA },
  ];
  return (
    <Svg viewBox={VIEW}>
      <Ground />
      <g className="lp-ink">
        {bars.map((b) => (
          <rect key={b.x} x={b.x} y={186 - b.h} width="48" height={b.h} fill={b.fill} />
        ))}
      </g>
      <g transform="translate(120 34)">
        <circle r="17" fill={HALDI} strokeWidth="2.5" />
        <path d="M-8 0L-2 7L9 -7" stroke={KAJAL} strokeWidth="3.5" />
      </g>
    </Svg>
  );
}

/** 5. It calls that buyer. */
export function CallsTheBuyer() {
  return (
    <Svg viewBox={VIEW}>
      <Ground />
      <Sun x={48} y={58} s={0.5} />
      <Line d="M84 62C120 40 140 44 156 60" />
      <g className="lp-ink">
        <Buyer x={168} y={190} s={0.78} />
      </g>
      <Waves x={126} y={50} flip />
    </Svg>
  );
}

/** 6. One call: the farmer and the buyer joined, and the order placed. */
export function OneCall() {
  return (
    <Svg viewBox={VIEW}>
      <Ground />
      <g className="lp-ink">
        <Farmer x={46} y={190} s={0.62} arm="ear" />
        <Buyer x={196} y={190} s={0.62} />
      </g>
      <Sun x={120} y={44} s={0.42} />
      <Line d="M98 54C76 58 70 66 64 76" />
      <Line d="M142 54C164 58 170 66 176 76" />
      <Basket x={120} y={190} s={0.62} />
    </Svg>
  );
}

export const CALL_ART = [CallFromAnyPhone, GreetedByName, LivePrices, BestBuyer, CallsTheBuyer, OneCall] as const;
