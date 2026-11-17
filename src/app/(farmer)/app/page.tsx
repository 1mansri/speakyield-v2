import type { Metadata } from "next";
import { container } from "@/composition/container";
import type { CropTile } from "@/core/ports/cropCatalog";
import { CallHead } from "@/ui/farmer/call/CallHead";
import { Said } from "@/ui/farmer/call/Said";
import { FarmerApp } from "@/ui/farmer/FarmerApp";

// Crops come from the database on every request; the page is not indexed (docs/12 §1–3).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SpeakYield: आज का मंडी भाव",
  robots: { index: false, follow: false },
};

export default async function FarmerPage() {
  let crops: CropTile[] = [];
  try {
    crops = await container.crops();
  } catch (error) {
    container.logger.error("crop list unavailable", { error: error instanceof Error ? error.name : "unknown" });
  }

  if (crops.length === 0) {
    // The empty state (docs/03, D47): the agent says what is wrong in plain words, and one action.
    return (
      <div className="farmer" lang="hi">
        <main className="fa-frame">
          <div className="fa-screen fa-call fa-empty">
            <CallHead status="थोड़ी देर बाद" />
            <div className="fa-feed">
              <Said who="agent" testId="message">
                अभी फ़सलें नहीं मिल पा रहीं। थोड़ी देर में फिर खोलिए।
              </Said>
            </div>
            <div className="fa-actions">
              <a className="fa-btn fa-btn-main" href="/app">
                फिर से खोलिए
              </a>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // No speech-to-text key → the phone gets tap-only mode, not an error (CLAUDE.md rule 5).
  return <FarmerApp crops={crops} voiceAvailable={container.voiceAvailable()} />;
}
