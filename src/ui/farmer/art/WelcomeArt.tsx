import { CartFarmer, Hut, Milestone, Plant, Road, Sun, Svg } from "./parts";

/**
 * Km 0 of the landing road: the hut in Malti, the sun, the farmer setting out with his cart of
 * parwal. Cropped to fill the welcome band on a phone (`slice`), whole elsewhere. Drawn small
 * enough to sit in the first screen's HTML (no image request).
 */
export function WelcomeArt({ className, slice = true }: { className?: string; slice?: boolean }) {
  return (
    <Svg viewBox="0 0 420 250" className={className} slice={slice}>
      <Road y={186} w={420} />
      <rect x="0" y="242" width="420" height="8" fill="url(#fa-hatch)" stroke="none" />
      <Sun x={66} y={52} s={0.55} />
      <Hut x={14} y={186} s={0.55} />
      <Milestone x={118} y={186} />
      <CartFarmer x={136} y={15} s={0.9} />
      <Plant x={404} y={186} s={0.62} />
    </Svg>
  );
}
