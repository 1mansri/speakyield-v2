import type { Metadata } from "next";
import { container } from "@/composition/container";
import type { CropTile } from "@/core/ports/cropCatalog";
import { ArtDefs } from "@/ui/farmer/art/parts";
import { EmptyArt } from "@/ui/farmer/art/EmptyArt";
import { FarmerApp } from "@/ui/farmer/FarmerApp";

// Crops come from the database on every request; the page is not indexed (docs/12 §1–3).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "बोलकर बेचें — आज का मंडी भाव",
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
    // The empty state (docs/03): the farmer, what is wrong in plain words, and one action.
    return (
      <div className="farmer" lang="hi">
        <ArtDefs />
        <main className="fa-frame">
          <div className="fa-screen fa-empty">
            <EmptyArt className="fa-empty-art" />
            <p className="fa-message" role="status">
              अभी फ़सलें नहीं मिल पा रहीं. थोड़ी देर में फिर खोलिए.
            </p>
            <a className="fa-btn fa-btn-neel fa-btn-tall" href="/app">
              फिर से खोलिए
            </a>
          </div>
        </main>
      </div>
    );
  }

  // No speech-to-text key → the phone gets tap-only mode, not an error (CLAUDE.md rule 5).
  return <FarmerApp crops={crops} voiceAvailable={container.voiceAvailable()} />;
}
