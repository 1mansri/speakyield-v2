import { Basket, Farmer, GOBAR, Hut, Svg } from "./parts";

/** The empty state of the whole app (no crops to show): the farmer at his door, his basket empty. */
export function EmptyArt({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 360 300" className={className}>
      <ellipse cx="180" cy="292" rx="176" ry="10" fill={GOBAR} />
      <Hut x={16} y={290} s={0.6} />
      <Farmer x={210} y={290} />
      <Basket x={306} y={290} s={0.9} empty />
    </Svg>
  );
}
