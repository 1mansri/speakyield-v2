import { matchCrop, prepareLexicon } from "./lexicon";
import { normalise, tokens } from "./normalise";

/**
 * The village in what a caller said ("मालती से बोल रहे हैं"), by the same matching as crop names:
 * exact first, then one recogniser slip on a long enough name; two equally near villages match
 * neither, and the agent asks again. Only villages in the reference data can match.
 */
export function matchVillage(text: string, villages: { id: number; nameHi: string }[]): number | null {
  const lexicon = prepareLexicon(villages.map((v) => ({ cropSlug: String(v.id), alias: v.nameHi })));
  const found = matchCrop(tokens(normalise(text)), lexicon);
  return found ? Number(found.cropSlug) : null;
}

/** Every crop named in a sentence ("आलू और परवल"), by slug, in the order said, each once. */
export function matchCrops(text: string, lexicon: ReturnType<typeof prepareLexicon>): string[] {
  const t = tokens(normalise(text));
  const found: string[] = [];
  let from = 0;
  while (from < t.length) {
    const m = matchCrop(t.slice(from), lexicon);
    if (!m) break;
    if (!found.includes(m.cropSlug)) found.push(m.cropSlug);
    from += m.end;
  }
  return found;
}
