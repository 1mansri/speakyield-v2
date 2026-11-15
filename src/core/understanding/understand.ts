import type { Intent } from "./intent";
import { matchCrop, type CropMatch, type prepareLexicon } from "./lexicon";
import { normalise, tokens } from "./normalise";
import { parseQuantity } from "./quantity";
import { CONTENT_RULES, REPLY_RULES } from "./rules";

/**
 * Sentence → intent, by rules alone (docs/05 §3 steps 1–3). The model fallback (step 4) arrives
 * in Phase 2; until then a sentence no rule understands is UNKNOWN, and the farmer gets the crop
 * photos. Pure: the lexicon is passed in.
 */

export interface Understanding {
  intent: Intent;
  understoodBy: "rule" | "none";
  /** How the crop was found, for the trace ("exact" or "fuzzy"). */
  cropMatch: CropMatch["how"] | null;
}

type Lexicon = ReturnType<typeof prepareLexicon>;

export function understand(text: string, lexicon: Lexicon): Understanding {
  const sentence = normalise(text);
  const t = tokens(sentence);
  const match = matchCrop(t, lexicon);
  const crop = match?.cropSlug;
  const withCrop = <T extends object>(i: T) => (crop ? { ...i, crop } : i);

  const fired = CONTENT_RULES.find((r) => r.test(sentence, t.length))?.kind;
  let intent: Intent;
  if (fired === "WHERE_TO_SELL" || fired === "SELL") {
    const kg = parseQuantity(t)?.kg ?? null;
    intent = withCrop({ kind: fired, ...(kg ? { quantityKg: kg } : {}) }) as Intent;
  } else if (fired === "ASK_PRICE") {
    intent = withCrop({ kind: "ASK_PRICE" as const });
  } else if (fired) {
    intent = { kind: fired } as Intent;
  } else if (crop) {
    // A crop named on its own ("परवल?") is a price question.
    intent = { kind: "ASK_PRICE", crop };
  } else {
    intent = { kind: REPLY_RULES.find((r) => r.test(sentence, t.length))?.kind ?? "UNKNOWN" } as Intent;
  }

  return { intent, understoodBy: intent.kind === "UNKNOWN" ? "none" : "rule", cropMatch: match?.how ?? null };
}
