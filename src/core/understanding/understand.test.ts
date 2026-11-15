import { describe, expect, it } from "vitest";
import type { LexiconEntry } from "../ports/cropLexicon";
import type { Intent } from "./intent";
import { prepareLexicon } from "./lexicon";
import { understand } from "./understand";

/**
 * The aliases as seeded (drizzle/reference-data.ts) plus each crop's Hindi name. Core tests cannot
 * import the seed file, so the list is repeated here; the lexicon adapter's contract test reads
 * the real one.
 */
const ALIASES: Record<string, string[]> = {
  parwal: ["परवल", "पटल", "पड़वल", "parwal", "parval"],
  bhindi: ["भिंडी", "भिन्डी", "bhindi", "okra"],
  "phool-gobhi": ["फूलगोभी", "फूल गोभी", "गोभी", "gobhi", "gobi", "cauliflower"],
  kheera: ["खीरा", "खिरा", "kheera", "khira", "cucumber"],
  mirch: ["मिर्च", "मिर्ची", "हरी मिर्च", "मिरचाई", "mirch", "mirchi"],
  aloo: ["आलू", "आलु", "aloo", "alu", "potato"],
  makka: ["मक्का", "मकई", "makka", "makai", "maize"],
};
const lexicon = prepareLexicon(Object.entries(ALIASES).flatMap(([cropSlug, list]) => list.map((alias): LexiconEntry => ({ cropSlug, alias }))));

type Row = [sentence: string, expected: Intent];

const CASES: Row[] = [
  // Price questions, as in the demo script and the interviews.
  ["आज परवल का भाव क्या है?", { kind: "ASK_PRICE", crop: "parwal" }],
  ["आज परवल का भाव क्या है।", { kind: "ASK_PRICE", crop: "parwal" }],
  ["परवल का रेट बताइए", { kind: "ASK_PRICE", crop: "parwal" }],
  ["परवल का दाम क्या चल रहा है", { kind: "ASK_PRICE", crop: "parwal" }],
  ["भिंडी का भाव", { kind: "ASK_PRICE", crop: "bhindi" }],
  ["भिन्डी का रेट क्या है", { kind: "ASK_PRICE", crop: "bhindi" }],
  ["आज फूलगोभी कितने का बिक रहा है", { kind: "ASK_PRICE", crop: "phool-gobhi" }],
  ["फूल गोभी का भाव बताओ", { kind: "ASK_PRICE", crop: "phool-gobhi" }],
  ["गोभी का क्या भाव है", { kind: "ASK_PRICE", crop: "phool-gobhi" }],
  ["खीरा का दाम", { kind: "ASK_PRICE", crop: "kheera" }],
  ["हरी मिर्च का भाव क्या है", { kind: "ASK_PRICE", crop: "mirch" }],
  ["मिरचाई के रेट का बताईं", { kind: "ASK_PRICE", crop: "mirch" }],
  ["आलू का भाव", { kind: "ASK_PRICE", crop: "aloo" }],
  ["आज आलू का भाव क्या है?", { kind: "ASK_PRICE", crop: "aloo" }],
  ["मक्का का भाव क्विंटल में बताइए", { kind: "ASK_PRICE", crop: "makka" }],
  ["मकई के कीमत केतना बा", { kind: "ASK_PRICE", crop: "makka" }],
  // Recogniser slips: nukta, chandrabindu, one wrong letter, compound split or joined.
  ["आज परवर का भाव क्या है", { kind: "ASK_PRICE", crop: "parwal" }],
  ["आज पड़वल का भाव क्या है", { kind: "ASK_PRICE", crop: "parwal" }],
  ["भिंडि का भाव", { kind: "ASK_PRICE", crop: "bhindi" }],
  ["फुलगोभी का रेट", { kind: "ASK_PRICE", crop: "phool-gobhi" }],
  ["फूलगोभी", { kind: "ASK_PRICE", crop: "phool-gobhi" }],
  ["aaj parwal ka bhav kya hai", { kind: "ASK_PRICE", crop: "parwal" }],
  ["bhindi rate", { kind: "ASK_PRICE", crop: "bhindi" }],
  // A crop named alone is a price question (also the answer to "किस फ़सल का?").
  ["परवल", { kind: "ASK_PRICE", crop: "parwal" }],
  ["आलू।", { kind: "ASK_PRICE", crop: "aloo" }],
  ["जी, भिंडी", { kind: "ASK_PRICE", crop: "bhindi" }],
  ["नहीं, परवल का भाव", { kind: "ASK_PRICE", crop: "parwal" }],
  // A price question with no crop: the app asks which crop.
  ["आज का भाव क्या है", { kind: "ASK_PRICE" }],
  ["मंडी का रेट बताइए", { kind: "ASK_PRICE" }],
  ["क्या चल रहा है आज", { kind: "ASK_PRICE" }],
  // Where to sell (Phase 2 answers these; the parse is ready).
  ["कहाँ बेचूँ?", { kind: "WHERE_TO_SELL" }],
  ["कहां बेचें परवल", { kind: "WHERE_TO_SELL", crop: "parwal" }],
  ["परवल कहाँ ज़्यादा भाव मिलेगा", { kind: "WHERE_TO_SELL", crop: "parwal" }],
  ["पाँच क्विंटल परवल किस मंडी में बेचूं", { kind: "WHERE_TO_SELL", crop: "parwal", quantityKg: 500 }],
  ["किधर बेचें", { kind: "WHERE_TO_SELL" }],
  // Selling.
  ["मुझे परवल बेचना है", { kind: "SELL", crop: "parwal" }],
  ["दस क्विंटल आलू बेचना है", { kind: "SELL", crop: "aloo", quantityKg: 1_000 }],
  ["ढाई क्विंटल भिंडी बेचनी है", { kind: "SELL", crop: "bhindi", quantityKg: 250 }],
  ["50 किलो मिर्च बेचूँगा", { kind: "SELL", crop: "mirch", quantityKg: 50 }],
  ["दो बोरा आलू बेचना है", { kind: "SELL", crop: "aloo" }],
  ["बेचना है", { kind: "SELL" }],
  // Short replies.
  ["हाँ", { kind: "YES" }],
  ["हां जी", { kind: "YES" }],
  ["ठीक है", { kind: "YES" }],
  ["नहीं", { kind: "NO" }],
  ["ना जी गलत है", { kind: "NO" }],
  ["दोबारा बोलिए", { kind: "REPEAT" }],
  ["फिर से सुनाइए", { kind: "REPEAT" }],
  ["मदद चाहिए", { kind: "HELP" }],
  ["समझ नहीं आया", { kind: "HELP" }],
  // Not understood: never guessed into a crop.
  ["", { kind: "UNKNOWN" }],
  ["नमस्ते", { kind: "UNKNOWN" }],
  ["आम का", { kind: "UNKNOWN" }],
  ["मौसम कैसा रहेगा कल", { kind: "UNKNOWN" }],
  ["हीरो हौंडा", { kind: "UNKNOWN" }],
];

describe("understand: sentence → intent by rules", () => {
  it(`covers at least 40 sentences (has ${CASES.length})`, () => {
    expect(CASES.length).toBeGreaterThanOrEqual(40);
  });

  it.each(CASES)("%j → %o", (sentence, expected) => {
    expect(understand(sentence, lexicon).intent).toEqual(expected);
  });

  it("says whether rules understood the sentence, and how the crop was found", () => {
    expect(understand("आज परवल का भाव क्या है", lexicon)).toMatchObject({ understoodBy: "rule", cropMatch: "exact" });
    expect(understand("आज परवर का भाव क्या है", lexicon)).toMatchObject({ understoodBy: "rule", cropMatch: "fuzzy" });
    expect(understand("नमस्ते", lexicon)).toMatchObject({ understoodBy: "none", cropMatch: null });
  });
});
