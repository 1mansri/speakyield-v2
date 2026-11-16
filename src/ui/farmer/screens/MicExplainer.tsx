"use client";

import { PHRASES } from "@/ui/content/phrases";
import { CHUNA, Farmer, GOBAR, KAJAL, SINDOOR, Svg } from "../art/parts";

/** The browser's own microphone prompt, drawn on a phone, with its allow button ringed. */
function PromptArt() {
  return (
    <Svg viewBox="0 0 360 300" label="फ़ोन का सवाल: आवाज़ सुनने दें? 'Allow' या 'अनुमति दें' वाला बटन दबाइए" className="fa-explainer-art">
      <ellipse cx="180" cy="292" rx="176" ry="10" fill={GOBAR} />
      <Farmer x={64} y={290} arm="phone" />
      <g transform="translate(150 6)">
        <rect x="0" y="0" width="200" height="280" rx="16" fill={KAJAL} />
        <rect x="10" y="24" width="180" height="232" fill={CHUNA} />
        <rect x="22" y="70" width="156" height="150" rx="6" fill="#FFFFFF" strokeWidth="2.5" />
        <circle cx="46" cy="98" r="13" fill={KAJAL} />
        <rect x="42" y="88" width="8" height="13" rx="4" fill="#FFFFFF" stroke="none" />
        <path d="M38 99a8 8 0 0 0 16 0" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M70 92H160M70 106H136" strokeWidth="5" />
        <rect x="32" y="158" width="58" height="40" rx="4" strokeWidth="2" />
        <text x="61" y="183" textAnchor="middle" fontSize="14" fill={KAJAL} stroke="none" fontFamily="var(--font-body)">
          Block
        </text>
        <rect x="100" y="158" width="68" height="40" rx="4" fill={KAJAL} strokeWidth="2" />
        <text x="134" y="175" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF" stroke="none" fontFamily="var(--font-body)">
          Allow
        </text>
        <text x="134" y="191" textAnchor="middle" fontSize="11" fill="#FFFFFF" stroke="none" fontFamily="var(--font-body)">
          अनुमति दें
        </text>
        <ellipse cx="134" cy="178" rx="48" ry="32" stroke={SINDOOR} strokeWidth="5" />
        <path d="M166 236L150 206L178 216Z" fill={SINDOOR} stroke={SINDOOR} />
      </g>
    </Svg>
  );
}

/**
 * Screen 14: before the browser's own microphone prompt, a picture of that prompt with its allow
 * button marked, the spoken line in the phone's bubble, and one button "ठीक है" whose tap triggers
 * the real prompt (docs/03, docs/05 §1).
 */
export function MicExplainer(props: { onOk: () => void; onBack: () => void }) {
  return (
    <div className="fa-screen fa-explainer">
      <p className="fa-bubble fa-bubble-static" data-who="phone" data-side="right" data-shown="true">
        <span data-on="true">{PHRASES.micExplainer}</span>
      </p>
      <div className="fa-explainer-pic">
        <PromptArt />
      </div>
      <div className="fa-explainer-actions">
        <button type="button" className="fa-btn fa-btn-neel fa-btn-tall" onClick={props.onOk} data-testid="mic-ok">
          ठीक है
        </button>
        <button type="button" className="fa-btn fa-btn-line" onClick={props.onBack}>
          बिना माइक के, फ़ोटो दबाकर
        </button>
      </div>
    </div>
  );
}
