import type { Metadata } from "next";
import type { CropTile } from "@/adapters/db/catalogRepo";
import { container } from "@/composition/container";
import { CropPriceButtons } from "@/ui/phase0/CropPriceButtons";

// Phase 0 walking skeleton: crop buttons that show the returned card. The farmer UI from
// docs/03 replaces this page in Phase 1.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SpeakYield — आज का भाव",
  robots: { index: false, follow: false },
};

export default async function FarmerApp() {
  let crops: CropTile[] = [];
  try {
    crops = await container.crops();
  } catch (error) {
    container.logger.error("crop list unavailable", { error: error instanceof Error ? error.name : "unknown" });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">आज का भाव</h1>
      {crops.length === 0 ? (
        <p role="status">अभी फ़सलें नहीं मिल पा रहीं. थोड़ी देर में फिर खोलिए.</p>
      ) : (
        <CropPriceButtons crops={crops} />
      )}
    </main>
  );
}
