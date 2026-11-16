/**
 * Drawings for the hero and the road's stops (docs/10, D41): no photographs of farmers anywhere on
 * the page, so where the reference showed a photograph in a stamp frame, the frame now holds a drawn
 * character or place from the farmer app's art (src/ui/farmer/art/parts.tsx). The drawings never
 * stand for a particular person; the names stay in the text, from the interviews.
 */
import { Basket, CartFarmer, Farmer, GOBAR, Gate, HALDI, Hut, KAJAL, Milestone, Plant, Road, Sun, Svg, Trellis } from "@/ui/farmer/art/parts";

/**
 * The hero (docs/10 section 2): the road frieze at km 0. The farmer stands at his door in Malti
 * with his phone to his ear, the parwal trellis behind him and the milestone at 0: the call is
 * where the 12 km road folds back to his doorstep.
 */
export function KmZero({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 560 400" className={className} slice>
      <Sun x={474} y={78} s={0.86} />
      <g className="lp-ink">
        <Hut x={34} y={318} s={0.92} />
        <Trellis x={250} y={318} s={0.74} />
      </g>
      <Road y={318} w={560} />
      <rect x="0" y="374" width="560" height="26" fill="url(#fa-hatch)" stroke="none" />
      <Plant x={222} y={318} s={0.6} />
      <g className="lp-ink">
        <Farmer x={420} y={350} s={0.98} arm="ear" />
      </g>
      <g transform="translate(468 176)" strokeWidth="3">
        <path d="M0 -10C6 -5 6 5 0 10" />
        <path d="M10 -18C20 -9 20 9 10 18" />
      </g>
      <Basket x={350} y={350} s={0.9} />
      <Milestone x={524} y={318} />
      <text x="524" y="306" fontSize="20" textAnchor="middle" fill={KAJAL} stroke="none" fontFamily="var(--font-display)">
        0
      </text>
    </Svg>
  );
}

/** Stop art in the stamp frame: one drawing per stop that had a photograph in the reference. */
export function StopFarmer() {
  return (
    <Svg viewBox="0 0 120 160">
      <rect x="0" y="0" width="120" height="160" fill={HALDI} stroke="none" />
      <ellipse cx="60" cy="152" rx="56" ry="8" fill={GOBAR} />
      <Farmer x={50} y={154} s={0.68} />
      <Basket x={96} y={154} s={0.5} />
    </Svg>
  );
}

export function StopCart() {
  return (
    <Svg viewBox="0 0 120 160">
      <rect x="0" y="0" width="120" height="160" fill={HALDI} stroke="none" />
      <ellipse cx="60" cy="152" rx="56" ry="8" fill={GOBAR} />
      <CartFarmer x={4} y={78} s={0.38} />
    </Svg>
  );
}

export function StopGate() {
  return (
    <Svg viewBox="0 0 120 160">
      <rect x="0" y="0" width="120" height="160" fill={HALDI} stroke="none" />
      <ellipse cx="60" cy="152" rx="56" ry="8" fill={GOBAR} />
      <Gate x={12} y={150} s={0.17} />
    </Svg>
  );
}

/** At km 12 the basket is empty: the parwal is sold. */
export function StopSold() {
  return (
    <Svg viewBox="0 0 120 160">
      <rect x="0" y="0" width="120" height="160" fill={HALDI} stroke="none" />
      <ellipse cx="60" cy="152" rx="56" ry="8" fill={GOBAR} />
      <Farmer x={50} y={154} s={0.68} />
      <Basket x={96} y={154} s={0.5} empty />
    </Svg>
  );
}
