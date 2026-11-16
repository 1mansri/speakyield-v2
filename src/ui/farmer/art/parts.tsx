/**
 * Shared drawings in the landing page's Mithila manner (D40, design/landing2/barah-kilometre.html):
 * a kajal double contour, flat pigment fills, hatching and scale patterns. The same farmer, cart,
 * hut, sun and mandi gate as the landing road. Patterns come from <ArtDefs/>, mounted once per page.
 * Animated parts carry a class; the motion itself is CSS (farmer.css), transform and opacity only.
 */
import type { ReactNode } from "react";

export const KAJAL = "#1B1712";
export const HALDI = "#E5A823";
export const SINDOOR = "#C8321B";
export const NEEL = "#24356F";
export const PATTA = "#2F7A3E";
export const CHUNA = "#F3EEDD";
export const GOBAR = "#C9B07A";

/** Stroke defaults for every drawing: the landing frieze's 3-unit kajal line. */
export const ink = {
  stroke: KAJAL,
  strokeWidth: 3,
  fill: "none",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Hidden pattern and symbol definitions shared by every drawing on the page. */
export function ArtDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <pattern id="fa-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke={KAJAL} strokeWidth="1.6" />
        </pattern>
        <pattern id="fa-scales" width="16" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 0a8 8 0 0 0 16 0M-8 6a8 8 0 0 0 16 0M8 6a8 8 0 0 0 16 0" fill="none" stroke={KAJAL} strokeWidth="1.4" />
        </pattern>
      </defs>
    </svg>
  );
}

export function Svg(props: { viewBox: string; label?: string; className?: string; children: ReactNode; slice?: boolean }) {
  return (
    <svg
      viewBox={props.viewBox}
      className={props.className}
      preserveAspectRatio={props.slice ? "xMidYMax slice" : "xMidYMax meet"}
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={props.label ? undefined : true}
      focusable="false"
      {...ink}
    >
      {props.children}
    </svg>
  );
}

/** A phone held in a hand: kajal body, chuna screen, the red button. */
export function Phone({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-12" y="-21" width="24" height="42" rx="4" fill={KAJAL} />
      <rect x="-8" y="-15" width="16" height="28" fill={CHUNA} strokeWidth="1.5" />
      <circle cx="0" cy="-1" r="5" fill={SINDOOR} strokeWidth="1.5" />
    </g>
  );
}

type Arm = "down" | "phone" | "ear" | "push";

/** Where each front arm meets the shoulder, as a point of the arm group's own box (CSS fill-box). */
const SHOULDER: Record<Arm, string> = { down: "10% 0%", push: "0% 0%", phone: "0% 36%", ear: "30% 64%" };
const armStyle = (arm: Arm) => ({ transformBox: "fill-box" as const, transformOrigin: SHOULDER[arm] });

/**
 * The farmer: red pagdi, almond eye in profile, hatched haldi kurta, chuna dhoti. Feet at (0, 0),
 * facing right, about 210 units tall. The front arm is a group (`fa-arm`) turning at the shoulder.
 */
export function Farmer({ x, y, s = 1, arm = "down", armClass, mouthClass }: { x: number; y: number; s?: number; arm?: Arm; armClass?: string; mouthClass?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-26 -74L-32 -8H-8L0 -46L8 -8H32L26 -74Z" fill={CHUNA} />
      <path d="M-30 -8L-36 0H-48M30 -8L36 0H48" />
      <path d="M-24 -144L-40 -98L-36 -84" />
      <path d="M-26 -150H26L34 -70H-34Z" fill={HALDI} />
      <path d="M-26 -150H26L34 -70H-34Z" fill="url(#fa-hatch)" />
      <path d="M-6 -150V-160M6 -150V-160" />
      <circle cx="2" cy="-180" r="21" fill={CHUNA} />
      <path d="M-19 -184C-18 -210 22 -212 24 -186C10 -194 -6 -193 -19 -184Z" fill={SINDOOR} />
      <path d="M-18 -188C-31 -182 -33 -168 -27 -160" stroke={SINDOOR} strokeWidth="6" />
      <path d="M4 -180C8 -186 17 -186 21 -180C17 -175 8 -175 4 -180Z" fill={CHUNA} />
      <circle cx="13" cy="-180" r="2.6" fill={KAJAL} />
      <path d="M22 -178L27 -170L21 -168" strokeWidth="2.5" />
      <path className={mouthClass} d="M10 -163C15 -159 22 -160 26 -164" />
      <g className={armClass} style={armClass ? armStyle(arm) : undefined}>
        {arm === "down" && <path d="M22 -146L36 -100L32 -88" />}
        {arm === "push" && <path d="M22 -146L50 -118L78 -112" />}
        {arm === "phone" && (
          <>
            <path d="M22 -146L42 -110L58 -128" />
            <Phone x={62} y={-142} r={-8} />
          </>
        )}
        {arm === "ear" && (
          <>
            <path d="M22 -146L42 -116L30 -170" />
            <Phone x={28} y={-180} r={18} />
          </>
        )}
      </g>
    </g>
  );
}

/** The buyer: white cap, indigo kurta with scale marks, a moustache; faces left. */
export function Buyer({ x, y, s = 1, armClass }: { x: number; y: number; s?: number; armClass?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${-s} ${s})`}>
      <path d="M-24 -70L-28 -8H-6L0 -40L6 -8H28L24 -70Z" fill={CHUNA} />
      <path d="M-28 -8L-34 0H-46M28 -8L34 0H46" />
      <path d="M-24 -144L-38 -98L-34 -86" />
      <path d="M-28 -150H28L32 -66H-32Z" fill={NEEL} />
      <path d="M-28 -150H28L32 -66H-32Z" fill="url(#fa-scales)" />
      <path d="M-6 -150V-160M6 -150V-160" />
      <circle cx="2" cy="-180" r="21" fill={CHUNA} />
      <path d="M-18 -190C-16 -206 20 -206 22 -190Z" fill={CHUNA} />
      <path d="M-18 -190H22" />
      <path d="M4 -180C8 -186 17 -186 21 -180C17 -175 8 -175 4 -180Z" fill={CHUNA} />
      <circle cx="13" cy="-180" r="2.6" fill={KAJAL} />
      <path d="M22 -178L27 -170L21 -168" strokeWidth="2.5" />
      <path d="M8 -164C12 -160 20 -160 26 -165M8 -164C12 -168 20 -168 26 -165" fill={KAJAL} strokeWidth="2" />
      <g className={armClass} style={armClass ? armStyle("ear") : undefined}>
        <path d="M22 -146L42 -116L30 -170" />
        <Phone x={28} y={-180} r={18} />
      </g>
    </g>
  );
}

/** The mud hut of Malti with its thatch (the landing road's first drawing). */
export function Hut({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0V-92H170V0Z" fill={CHUNA} />
      <path d="M8 -8V-84H162V-8" />
      <path d="M64 0V-62H106V0Z" fill={NEEL} />
      <circle cx="30" cy="-50" r="7" fill={SINDOOR} />
      <circle cx="140" cy="-50" r="7" fill={SINDOOR} />
      <path d="M-22 -92L85 -176L192 -92Z" fill={HALDI} />
      <path d="M-4 -98L85 -166L174 -98Z" fill="url(#fa-hatch)" />
    </g>
  );
}

/** The sun with a face and twelve vermilion rays. */
export function Sun({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const rays = Array.from({ length: 12 }, (_, i) => <path key={i} d="M-9 -47L0 -70L9 -47Z" fill={SINDOOR} transform={`rotate(${i * 30})`} />);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {rays}
      <circle r="44" fill={HALDI} />
      <circle r="36" />
      <path d="M-24 -8C-18 -16 -8 -16 -3 -8C-8 -2 -18 -2 -24 -8ZM3 -8C8 -16 18 -16 24 -8C18 -2 8 -2 3 -8Z" fill={CHUNA} />
      <circle cx="-13" cy="-8" r="2.6" fill={KAJAL} />
      <circle cx="13" cy="-8" r="2.6" fill={KAJAL} />
      <path d="M0 -4V10M-12 18C-4 26 4 26 12 18" />
    </g>
  );
}

function ParwalFruit({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0V10" />
      <path d="M0 10C11 20 11 44 0 56C-11 44 -11 20 0 10Z" fill={PATTA} />
      <path d="M0 16V50" stroke={CHUNA} strokeWidth="2" />
    </g>
  );
}

/** The parwal trellis by the hut. */
export function Trellis({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0V-156M6 0V-156M180 0V-156M186 0V-156M-10 -156H196M-10 -149H196" />
      <path d="M3 -150C34 -118 62 -172 93 -140S152 -118 183 -150" />
      <ParwalFruit x={34} y={-136} />
      <ParwalFruit x={74} y={-150} />
      <ParwalFruit x={116} y={-134} />
      <ParwalFruit x={154} y={-128} />
    </g>
  );
}

/** A basket of parwal; `empty` when there is nothing to show. */
export function Basket({ x, y, s = 1, empty = false }: { x: number; y: number; s?: number; empty?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {!empty && <path d="M-30 -30C-22 -50 22 -50 30 -30Z" fill={PATTA} />}
      {!empty && <path d="M-30 -30C-22 -50 22 -50 30 -30Z" fill="url(#fa-scales)" />}
      <path d="M-38 -30H38L28 0H-28Z" fill={SINDOOR} />
      <path d="M-34 -18H34" strokeWidth="2" />
    </g>
  );
}

/** A leafy plant with a haldi flower. */
export function Plant({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0C-4 -40 4 -70 0 -110" />
      <path d="M0 -18C-30 -22 -40 -44 -36 -58C-18 -54 -4 -40 0 -18Z" fill={PATTA} />
      <path d="M0 -40C30 -44 40 -66 36 -80C18 -76 4 -62 0 -40Z" fill={PATTA} />
      <path d="M0 -66C-24 -70 -31 -88 -28 -99C-14 -96 -3 -84 0 -66Z" fill={PATTA} />
      <circle cx="0" cy="-118" r="9" fill={HALDI} />
      <circle cx="0" cy="-118" r="3" fill={KAJAL} />
    </g>
  );
}

/** The Bazar Samiti gate, without its sign text (the drawings carry no words). */
export function Gate({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0V-218H46V0ZM520 0V-218H566V0Z" fill={CHUNA} />
      <path d="M9 -8V-210H37V-8ZM529 -8V-210H557V-8Z" fill="url(#fa-hatch)" />
      <path d="M-20 -218V-262H586V-218Z" fill={HALDI} />
      <path d="M-11 -226V-254H577V-226Z" />
      <path d="M170 -262L283 -290L396 -262Z" fill={SINDOOR} />
      <path d="M430 -218V-190M384 -190H476M384 -190L370 -150M384 -190L398 -150M476 -190L462 -150M476 -190L490 -150" />
      <path d="M362 -150H406C402 -136 366 -136 362 -150ZM454 -150H498C494 -136 458 -136 454 -150Z" fill={SINDOOR} />
    </g>
  );
}

/** The road strip of the frieze: gobar wash, double edges, dashed chuna centre line, hatched verge. */
export function Road({ y, w }: { y: number; w: number }) {
  return (
    <g>
      <rect x="0" y={y} width={w} height="56" fill={GOBAR} stroke="none" />
      <path d={`M0 ${y}H${w}M0 ${y + 6}H${w}M0 ${y + 50}H${w}M0 ${y + 56}H${w}`} />
      <path d={`M0 ${y + 28}H${w}`} stroke={CHUNA} strokeWidth="4" strokeDasharray="26 22" strokeLinecap="butt" />
    </g>
  );
}

/** The farmer pushing his cart of parwal, exactly as on the landing road (viewBox units 300 × 200). */
export function CartFarmer({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M46 160L40 190H28M80 158L88 190H100" />
      <path d="M40 120H84L94 160L64 150L32 162Z" fill={CHUNA} />
      <path d="M46 58H76L84 120H40Z" fill={HALDI} />
      <path d="M46 58H76L84 120H40Z" fill="url(#fa-hatch)" />
      <path d="M74 68L114 98M72 78L112 106" />
      <circle cx="60" cy="40" r="17" fill={CHUNA} />
      <path d="M43 37C44 14 77 14 79 34C67 27 54 28 43 37Z" fill={SINDOOR} />
      <path d="M58 42C62 36 71 36 75 42C71 47 62 47 58 42Z" fill={CHUNA} />
      <circle cx="67" cy="42" r="2.6" fill={KAJAL} />
      <path d="M110 96L132 112" />
      <path d="M136 108C142 56 276 56 282 108Z" fill={PATTA} />
      <path d="M136 108C142 56 276 56 282 108Z" fill="url(#fa-scales)" />
      <path d="M124 108H292L283 126H132Z" fill={SINDOOR} />
      {[160, 254].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="160" r="30" fill={CHUNA} />
          <circle cx={cx} cy="160" r="22" />
          <path d={`M${cx} 138V182M${cx - 22} 160H${cx + 22}M${cx - 15.5} 144.5L${cx + 15.5} 175.5M${cx + 15.5} 144.5L${cx - 15.5} 175.5`} strokeWidth="2" />
          <circle cx={cx} cy="160" r="6" fill={KAJAL} />
        </g>
      ))}
    </g>
  );
}

/** A milestone with its haldi cap, as on Indian roads and the landing frieze. */
export function Milestone({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-26 0V-48a26 26 0 0 1 52 0V0Z" fill={CHUNA} />
      <path d="M-26 -42v-6a26 26 0 0 1 52 0v6Z" fill={HALDI} />
    </g>
  );
}

/** The landing frieze's tree: a round green crown with chuna leaves and a haldi centre. */
export function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const leaves = [0, 60, 120, 180, 240, 300].map((r) => (
    <path key={r} d="M0 -196C-12 -184 -12 -170 0 -160C12 -170 12 -184 0 -196Z" fill={CHUNA} transform={`rotate(${r} 0 -160)`} />
  ));
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-11 0C-8 -44 -8 -70 -12 -104M11 0C8 -44 8 -70 12 -104" />
      <path d="M-4 -8V-96M4 -8V-96" strokeWidth="1.6" />
      <circle cx="0" cy="-160" r="64" fill={PATTA} />
      <circle cx="0" cy="-160" r="54" />
      {leaves}
      <circle cx="0" cy="-160" r="10" fill={HALDI} />
    </g>
  );
}

/** The landing frieze's indigo bird. */
export function Bird({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22 0C-20 -19 10 -21 22 -7L36 -11L27 0C19 15 -9 15 -22 0Z" fill={NEEL} />
      <circle cx="16" cy="-6" r="2.4" fill={CHUNA} />
      <path d="M-22 0L-44 -9M-22 2L-46 4M-22 4L-42 15" />
    </g>
  );
}
