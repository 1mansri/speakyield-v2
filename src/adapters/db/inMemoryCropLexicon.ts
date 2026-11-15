import type { CropLexicon, LexiconEntry } from "@/core/ports/cropLexicon";
import { sortEntries } from "./cropLexiconRepo";

/** Fake lexicon: the given entries, sorted as the Drizzle one sorts them. */
export class InMemoryCropLexicon implements CropLexicon {
  calls = 0;

  constructor(private readonly list: LexiconEntry[]) {}

  async entries(): Promise<LexiconEntry[]> {
    this.calls += 1;
    const unique = new Map(this.list.map((e) => [`${e.cropSlug}|${e.alias}`, e]));
    return sortEntries([...unique.values()]);
  }
}
