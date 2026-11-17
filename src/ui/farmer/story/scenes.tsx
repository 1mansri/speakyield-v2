/**
 * The story's five scenes as call screens (docs/13 "The story", D47). Each scene gets its lines as
 * cards (already marked shown or not by the narration's clock) and places them around its one
 * picture: the agent's face, every nearby mandi's price as empty digit boxes (a picture never shows a
 * made-up price or mandi, CLAUDE.md rule 4), the deal stamp, the pickup truck, the crops. Motion is
 * CSS started by the scene's cue classes (`.c0`, `.c1`): transform and opacity only.
 */
import type { ReactNode } from "react";
import { cropPhoto } from "@/ui/content/credits";
import { AgentAvatar, Face } from "../call/Avatar";
import { PinGlyph, TickGlyph } from "../call/glyphs";

type Scene = (props: { cards: ReactNode[] }) => ReactNode;

/** The head of each scene: the agent alone, or the three on the call in the deal scene. */
export type SceneHead = { kind: "agent" } | { kind: "three" };

/** Scene 1: the agent introduces itself, like an incoming call. */
function Hello({ cards }: { cards: ReactNode[] }) {
  return (
    <>
      <div className="fa-scene-pic fa-scene-hello">
        <AgentAvatar size="lg" rings />
      </div>
      {cards}
    </>
  );
}

/** Scene 2: the farmer asks; the agent answers with every nearby mandi, digits not yet filled. */
function Prices({ cards }: { cards: ReactNode[] }) {
  return (
    <>
      {cards[0]}
      {cards[1]}
      <div className="fa-scene-pic fa-mandis" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="fa-mandi-row" style={{ ["--i" as string]: i }}>
            <PinGlyph />
            <i className="fa-mandi-name" />
            <span className="fa-digits">
              ₹<b />
              <b />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

/** Scene 3: the buyer joins the call; the farmer agrees, and the deal is stamped. */
function Deal({ cards }: { cards: ReactNode[] }) {
  return (
    <>
      {cards[0]}
      <div className="fa-deal">
        {cards[1]}
        <span className="fa-deal-stamp" aria-hidden="true">
          <TickGlyph />
          सौदा पक्का
        </span>
      </div>
    </>
  );
}

/** Scene 4: the truck leaves the farmer's house with the crop. */
function Pickup({ cards }: { cards: ReactNode[] }) {
  return (
    <>
      <div className="fa-scene-pic fa-pickup" aria-hidden="true">
        <svg viewBox="0 0 320 150">
          <path d="M0 132H320" stroke="#0e3fa8" strokeWidth="10" />
          <path d="M8 132V78L48 50L88 78V132Z" fill="#fff3d1" stroke="#0a2a73" strokeWidth="4" strokeLinejoin="round" />
          <path d="M2 82L48 44L94 82" fill="none" stroke="#f28c1b" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="38" y="98" width="20" height="34" fill="#0a2a73" />
          <g className="fa-truck">
            <rect x="120" y="70" width="104" height="46" rx="4" fill="#ffffff" stroke="#0a2a73" strokeWidth="4" />
            <circle cx="140" cy="76" r="9" fill="#9fc46a" />
            <circle cx="160" cy="74" r="10" fill="#f6f1e4" stroke="#9fc46a" strokeWidth="3" />
            <circle cx="182" cy="76" r="9" fill="#9fc46a" />
            <circle cx="202" cy="75" r="9" fill="#f6f1e4" stroke="#9fc46a" strokeWidth="3" />
            <path d="M224 82H252L272 100V116H224Z" fill="#ffc42e" stroke="#0a2a73" strokeWidth="4" strokeLinejoin="round" />
            <path d="M232 88H250L262 100H232Z" fill="#d6e2ff" />
            <circle cx="146" cy="120" r="13" fill="#0a2a73" />
            <circle cx="146" cy="120" r="5" fill="#ffffff" />
            <circle cx="248" cy="120" r="13" fill="#0a2a73" />
            <circle cx="248" cy="120" r="5" fill="#ffffff" />
          </g>
        </svg>
      </div>
      {cards}
    </>
  );
}

const STORY_CROPS = ["phool-gobhi", "parwal", "bhindi", "aloo"];

/** Scene 5: what works today; the crops come up, ready for the first tap. */
function Today({ cards }: { cards: ReactNode[] }) {
  return (
    <>
      {cards[0]}
      <div className="fa-scene-pic fa-scene-crops" aria-hidden="true">
        {STORY_CROPS.map((slug, i) => {
          const photo = cropPhoto(slug);
          return (
            <span key={slug} className="fa-chip-photo" style={{ ["--i" as string]: i }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo && <img src={photo} alt="" width={96} height={96} decoding="async" />}
            </span>
          );
        })}
      </div>
      {cards[1]}
    </>
  );
}

export const SCENES: readonly Scene[] = [Hello, Prices, Deal, Pickup, Today];

export const SCENE_HEADS: readonly SceneHead[] = [{ kind: "agent" }, { kind: "agent" }, { kind: "three" }, { kind: "agent" }, { kind: "agent" }];

/** The three on the call, for the deal scene's head. */
export function ThreeFaces() {
  return (
    <span className="fa-three" aria-hidden="true">
      <Face who="farmer" />
      <AgentAvatar size="sm" />
      <Face who="buyer" />
    </span>
  );
}
