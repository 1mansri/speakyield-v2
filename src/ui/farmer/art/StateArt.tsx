/**
 * The farmer in the error and empty states (docs/03 "Identity": characters appear on the empty and
 * error states): his head and shoulders with a thought bubble. A question mark when he was not
 * understood or no market has a price; a crossed-out mic when the app runs by photos only; broken
 * signal bars when the network is down. Same drawing as everywhere else, no words inside.
 */
import { CHUNA, HALDI, KAJAL, SINDOOR, Svg } from "./parts";

export type StateMood = "puzzled" | "nomic" | "nosignal";

function Thought({ mood }: { mood: StateMood }) {
  if (mood === "puzzled") {
    return (
      <text x="92" y="44" fontSize="34" textAnchor="middle" fill={SINDOOR} stroke="none" fontFamily="var(--font-display)">
        ?
      </text>
    );
  }
  if (mood === "nomic") {
    return (
      <g strokeWidth="2.5">
        <rect x="86" y="18" width="12" height="20" rx="6" fill={KAJAL} />
        <path d="M80 32a12 12 0 0 0 24 0M92 44v5" />
        <path d="M78 16L106 48" stroke={SINDOOR} strokeWidth="4" />
      </g>
    );
  }
  return (
    <g strokeWidth="2.5">
      <path d="M80 44V38M88 44V32M96 44V26M104 44V20" strokeWidth="4" />
      <path d="M78 16L106 48" stroke={SINDOOR} strokeWidth="4" />
    </g>
  );
}

export function StateArt({ mood, className }: { mood: StateMood; className?: string }) {
  return (
    <Svg viewBox="0 0 120 100" className={className}>
      <path d="M8 100C10 82 22 74 40 74C58 74 70 82 72 100Z" fill={HALDI} />
      <path d="M8 100C10 82 22 74 40 74C58 74 70 82 72 100Z" fill="url(#fa-hatch)" />
      <circle cx="40" cy="54" r="20" fill={CHUNA} />
      <path d="M22 50C23 25 61 24 63 48C50 41 35 41 22 50Z" fill={SINDOOR} />
      <path d="M42 54C46 49 54 49 58 54C54 58 46 58 42 54Z" fill={CHUNA} />
      <circle cx="50" cy="54" r="2.4" fill={KAJAL} />
      <path d="M60 56L64 62L59 64" strokeWidth="2.5" />
      <circle cx="64" cy="38" r="3" fill={CHUNA} strokeWidth="2" />
      <circle cx="71" cy="30" r="4.5" fill={CHUNA} strokeWidth="2" />
      <path d="M76 14C78 4 94 2 100 10C110 6 118 14 114 24C120 32 112 44 102 42C98 52 82 52 78 44C66 46 64 32 72 28C66 20 70 12 76 14Z" fill={CHUNA} />
      <Thought mood={mood} />
    </Svg>
  );
}
