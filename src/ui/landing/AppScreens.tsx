"use client";

import type { CropTile as Crop } from "@/core/ports/cropCatalog";
import { CropTile } from "@/ui/farmer/components/CropTile";
import { MicGlyph } from "@/ui/farmer/components/MicDock";

/**
 * The farmer app's home screen as it is at /app (docs/10 section 5a: "the real app screen, the
 * actual components, not a mock-up"): the app's own crop tiles from the database and its mic glyph,
 * styled by farmer.css. The mic is the same markup without MicDock's behaviour, because MicDock
 * listens for Space on the whole document, which would stop Space from scrolling this page.
 * The screen is `inert`: it is a picture of the app here; the real one is one link away.
 */
export function AskScreen({ crops }: { crops: Crop[] }) {
  return (
    <div className="farmer lp-appscreen" lang="hi" inert>
      <div className="fa-header">
        <span className="fa-wordmark">बोलकर बेचें</span>
      </div>
      <p className="fa-prompt">फ़सल का भाव पूछिए</p>
      <div className="fa-micdock" data-sides="false">
        <div className="fa-micstack">
          <div className="fa-micwrap">
            <span className="fa-ring" aria-hidden="true" />
            <span className="fa-mic" data-state="idle" data-pulse="false">
              <MicGlyph />
            </span>
          </div>
          <span className="fa-miclabel" data-state="idle" data-long="false">
            बोलिए
          </span>
        </div>
      </div>
      <div className="fa-tiles" data-count={Math.min(crops.length, 4)} data-pulse="false">
        {crops.slice(0, 4).map((c) => (
          <CropTile key={c.slug} slug={c.slug} nameHi={c.nameHi} onPick={() => undefined} />
        ))}
      </div>
    </div>
  );
}
