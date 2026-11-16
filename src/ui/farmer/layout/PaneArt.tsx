"use client";

import { WelcomeArt } from "../art/WelcomeArt";
import { SceneAsk, SceneHello } from "../story/scenes";

export type PaneView = "welcome" | "story" | "home" | "choose" | "answer" | "explainer";

/** The character that goes with each screen: the farmer at his door, asking, or the road out of Malti during the story. */
function Art({ view }: { view: PaneView }) {
  if (view === "home" || view === "choose" || view === "explainer") return <SceneAsk />;
  if (view === "story") return <WelcomeArt className="fa-pane-road" slice={false} />;
  return <SceneHello />;
}

/** The desktop's left pane (docs/03 "Responsiveness", ≥ 1024 px): the name, and the scene of the moment. */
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
