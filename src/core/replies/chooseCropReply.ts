import type { CropTile } from "../ports/cropCatalog";
import type { ChooseCropCard, ChooseCropReason } from "./turnResponse";

/**
 * Crop choice (docs/03 screens 11 and 2, docs/05 §4): when the crop is missing, when nothing was
 * understood, and when the farmer asked for something this version cannot do yet. The speech names
 * every crop, so it works with no screen (rule 14). A miss blames the app, never the farmer, and a
 * second miss in a row does not repeat the first message (docs/03 "First visit", step 6).
 */

/** The example sentence the app teaches (docs/03 "First visit", step 5). */
export const EXAMPLE_QUESTION = "आज परवल का भाव क्या है?";

/** "परवल, भिंडी, फूलगोभी या आलू". */
export function cropListSpoken(crops: CropTile[]): string {
  const names = crops.map((c) => c.nameHi);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} या ${names.at(-1)}`;
}

const TEXT: Record<ChooseCropReason, { title: string; speech: (list: string) => string }> = {
  need_crop: {
    title: "किस फ़सल का भाव?",
    speech: (list) => `किस फ़सल का भाव चाहिए? ${list}. फ़सल का नाम बोलिए, या उसकी फ़ोटो दबाइए.`,
  },
  not_understood: {
    title: "समझ नहीं आया. फ़सल चुनिए:",
    speech: (list) => `माफ़ कीजिए, मुझसे सुनने में ग़लती हुई. ऐसे पूछिए: ${EXAMPLE_QUESTION} या फ़सल चुनिए: ${list}.`,
  },
  not_understood_again: {
    title: "फ़सल चुनिए:",
    speech: (list) => `कोई बात नहीं. फ़सल की फ़ोटो दबाइए, या उसका नाम बोलिए: ${list}.`,
  },
  not_yet: {
    title: "अभी सिर्फ़ भाव मिलता है. फ़सल चुनिए:",
    speech: (list) => `अभी मैं सिर्फ़ मंडी का भाव बता सकती हूँ. किस फ़सल का भाव चाहिए? ${list}.`,
  },
  help: {
    title: "फ़सल चुनिए:",
    speech: (list) => `मैं सब्ज़ी का मंडी भाव बताती हूँ. लाल बटन दबाकर पूछिए: ${EXAMPLE_QUESTION} या फ़सल चुनिए: ${list}.`,
  },
};

export function renderChooseCrop(reason: ChooseCropReason, crops: CropTile[]): { speech: string; card: ChooseCropCard } {
  const t = TEXT[reason];
  return {
    speech: t.speech(cropListSpoken(crops)),
    card: { kind: "choose_crop", reason, titleHi: t.title, crops: crops.map((c) => ({ slug: c.slug, nameHi: c.nameHi })) },
  };
}
