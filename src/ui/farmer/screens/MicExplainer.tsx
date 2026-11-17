"use client";

import { PHRASES } from "@/ui/content/phrases";
import { CallHead } from "../call/CallHead";
import { Said } from "../call/Said";

/** The browser's own microphone question, drawn, with its allow button ringed in voice red. */
function PromptPicture() {
  return (
    <svg
      viewBox="0 0 300 168"
      className="fa-prompt-pic"
      role="img"
      aria-label="फ़ोन का सवाल: आवाज़ सुनने दें? 'Allow' या 'अनुमति दें' वाला बटन दबाइए"
    >
      <rect x="6" y="6" width="288" height="156" rx="16" fill="#ffffff" />
      <circle cx="40" cy="44" r="16" fill="#0a2a73" />
      <rect x="35.5" y="33" width="9" height="15" rx="4.5" fill="#ffffff" />
      <path d="M31 44a9 9 0 0 0 18 0M40 53v4" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M68 38H250M68 54H200" stroke="#9aa6c2" strokeWidth="8" strokeLinecap="round" />
      <rect x="30" y="94" width="104" height="48" rx="10" fill="none" stroke="#9aa6c2" strokeWidth="2.5" />
      <text x="82" y="124" textAnchor="middle" fontSize="17" fill="#3b4a6b" fontFamily="var(--font-body)">
        Block
      </text>
      <rect x="160" y="94" width="112" height="48" rx="10" fill="#0a2a73" />
      <text x="216" y="114" textAnchor="middle" fontSize="16" fontWeight="700" fill="#ffffff" fontFamily="var(--font-body)">
        Allow
      </text>
      <text x="216" y="133" textAnchor="middle" fontSize="13" fill="#ffffff" fontFamily="var(--font-body)">
        अनुमति दें
      </text>
      <rect x="152" y="86" width="128" height="64" rx="16" fill="none" stroke="#e8372c" strokeWidth="5" />
    </svg>
  );
}

/**
 * Screen 14: before the browser's own microphone prompt, the agent says what is about to happen, a
 * picture of that prompt marks its allow button, and one button "ठीक है" triggers the real prompt
 * (docs/03, docs/05 §1). The second, quieter button stays on photos only.
 */
export function MicExplainer(props: { onOk: () => void; onBack: () => void }) {
  return (
    <div className="fa-screen fa-call fa-explainer">
      <CallHead status="बोल रही है" />
      <div className="fa-feed">
        <Said who="agent">{PHRASES.micExplainer}</Said>
        <PromptPicture />
      </div>
      <div className="fa-actions">
        <button type="button" className="fa-btn fa-btn-main" onClick={props.onOk} data-testid="mic-ok">
          ठीक है
        </button>
        <button type="button" className="fa-btn fa-btn-line" onClick={props.onBack}>
          बिना माइक के, फ़ोटो दबाकर
        </button>
      </div>
    </div>
  );
}
