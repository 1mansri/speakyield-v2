"use client";

import { PHRASES } from "@/ui/content/phrases";

/**
 * Screen 14: before the browser's own microphone prompt, a picture of that prompt with its allow
 * button marked, and one button "ठीक है" whose tap triggers the real prompt (docs/03, docs/05 §1).
 */
export function MicExplainer(props: { onOk: () => void; onBack: () => void }) {
  return (
    <div className="fa-screen fa-explainer">
      <svg viewBox="0 0 320 250" role="img" aria-label="फ़ोन का सवाल: आवाज़ सुनने दें? अनुमति दें वाला बटन दबाइए">
        <rect x="14" y="20" width="292" height="190" rx="10" fill="#FBF8F0" stroke="#2A211A" strokeWidth="3" />
        <circle cx="46" cy="58" r="16" fill="#2A211A" />
        <rect x="41" y="47" width="10" height="16" rx="5" fill="#FBF8F0" />
        <path d="M36 58 a10 10 0 0 0 20 0" stroke="#FBF8F0" strokeWidth="2.5" fill="none" />
        <rect x="74" y="46" width="200" height="10" rx="3" fill="#2A211A" opacity="0.55" />
        <rect x="74" y="64" width="150" height="10" rx="3" fill="#2A211A" opacity="0.3" />
        <rect x="36" y="140" width="110" height="46" rx="4" fill="none" stroke="#6B625A" strokeWidth="2" />
        <text x="91" y="170" textAnchor="middle" fontSize="18" fill="#6B625A">
          Block
        </text>
        <rect x="170" y="140" width="116" height="46" rx="4" fill="#2A211A" />
        <text x="228" y="162" textAnchor="middle" fontSize="16" fontWeight="700" fill="#FBF8F0">
          Allow
        </text>
        <text x="228" y="179" textAnchor="middle" fontSize="13" fill="#FBF8F0">
          अनुमति दें
        </text>
        <ellipse cx="228" cy="163" rx="74" ry="40" fill="none" stroke="#B5301A" strokeWidth="4" />
        <path d="M262 236 l-14 -36 l26 14 z" fill="#B5301A" />
      </svg>
      <p className="fa-band" style={{ margin: 0 }}>
        {PHRASES.micExplainer}
      </p>
      <div className="fa-spacer" />
      <button type="button" className="fa-btn fa-btn-primary" onClick={props.onOk} data-testid="mic-ok">
        ठीक है
      </button>
      <button type="button" className="fa-btn fa-btn-quiet" onClick={props.onBack}>
        बिना माइक के, फ़ोटो दबाकर
      </button>
    </div>
  );
}
