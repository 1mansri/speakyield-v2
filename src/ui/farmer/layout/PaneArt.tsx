"use client";

import { Basket, Bird, CartFarmer, CHUNA, Farmer, Hut, KAJAL, Milestone, PATTA, Plant, Road, SINDOOR, Sun, Svg, Trellis, Tree } from "../art/parts";

export type PaneView = "welcome" | "story" | "home" | "choose" | "answer" | "explainer";

const W = 960;
const ROAD = 470;

/** The frieze behind every pane scene: sky ornaments, the road with its hatched verge. */
function Frieze({ children, sunX = 690 }: { children: React.ReactNode; sunX?: number }) {
  return (
    <Svg viewBox={`0 0 ${W} 600`} className="fa-pane-svg" slice>
      <Bird x={250} y={96} s={1.1} />
      <Sun x={sunX} y={112} s={1.05} />
      <Road y={ROAD} w={W} />
      <rect x="0" y={ROAD + 56} width={W} height="74" fill="url(#fa-hatch)" stroke="none" />
      {children}
    </Svg>
  );
}

/** At his door with his phone and a basket of parwal (welcome, answer). */
function Door() {
  return (
    <Frieze>
      <Hut x={96} y={ROAD} s={1.2} />
      <Trellis x={660} y={ROAD} s={0.95} />
      <Milestone x={348} y={ROAD} />
      <Farmer x={450} y={ROAD} s={1.7} arm="phone" />
      <Basket x={590} y={ROAD} s={1.3} />
      <Plant x={920} y={ROAD} s={0.9} />
    </Frieze>
  );
}

/** He asks aloud and the phone's red button listens (home, the crop choice, the mic explainer). */
function Ask() {
  return (
    <Frieze sunX={790}>
      <Tree x={150} y={ROAD} s={1.1} />
      <Farmer x={350} y={ROAD} s={1.7} />
      <g transform="translate(406 152)">
        <path d="M0 -14C9 -6 9 8 0 16M14 -26C28 -12 28 14 14 28M28 -38C48 -18 48 20 28 40" />
      </g>
      <g transform="translate(500 140)">
        <rect x="0" y="0" width="190" height="330" rx="18" fill={KAJAL} />
        <rect x="14" y="30" width="162" height="270" fill={CHUNA} />
        <circle cx="95" cy="138" r="54" stroke={SINDOOR} strokeWidth="4" />
        <circle cx="95" cy="138" r="44" fill={SINDOOR} />
        <rect x="86" y="114" width="18" height="32" rx="9" fill={CHUNA} stroke="none" />
        <path d="M76 138a19 19 0 0 0 38 0M95 157v12" stroke={CHUNA} strokeWidth="4" />
        {[26, 64, 102, 140].map((x) => (
          <rect key={x} x={x} y="232" width="26" height="26" fill={PATTA} strokeWidth="2" />
        ))}
      </g>
      <Plant x={800} y={ROAD} s={0.9} />
    </Frieze>
  );
}

/** The road out of Malti, as on the landing page (during the story). */
function Road0() {
  return (
    <Frieze>
      <Hut x={96} y={ROAD} s={1.05} />
      <Milestone x={290} y={ROAD} />
      <CartFarmer x={330} y={ROAD - 285} s={1.5} />
      <Tree x={880} y={ROAD} s={0.9} />
    </Frieze>
  );
}

function Art({ view }: { view: PaneView }) {
  if (view === "home" || view === "choose" || view === "explainer") return <Ask />;
  if (view === "story") return <Road0 />;
  return <Door />;
}

/**
 * The desktop's left pane (docs/03 "Responsiveness", ≥ 1024 px): the name large, and a frieze
 * scene that fills the pane, with the same characters as the landing road and the story.
 */
export default function PaneArt({ view }: { view: PaneView }) {
  return (
    <div className="fa-pane-in">
      <div className="fa-pane-head">
        <p className="fa-pane-name">बोलकर बेचें</p>
        <p className="fa-pane-line">सब्ज़ी का आज का मंडी भाव, बोलकर पूछिए.</p>
      </div>
      <div className="fa-pane-art" data-view={view}>
        <Art view={view} />
      </div>
    </div>
  );
}
