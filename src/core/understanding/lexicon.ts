import type { LexiconEntry } from "../ports/cropLexicon";
import { normalise, tokens } from "./normalise";

/**
 * Finds the crop in a sentence (docs/05 §3 step 2): exact match on any alias first (aliases may
 * be several words, "फूल गोभी"), then a near match at edit distance 1, counted in Unicode code
 * points, for recogniser slips ("परवर" for "परवल"). Near matches need an alias of at least four
 * code points: shorter words are too easily one edit away from ordinary words. If a near match
 * fits two different crops equally, nothing is matched, and the farmer is shown the crop photos.
 */

export interface CropMatch {
  cropSlug: string;
  how: "exact" | "fuzzy";
  /** Token range [start, end) in the sentence. */
  start: number;
  end: number;
}

interface PreparedAlias {
  cropSlug: string;
  words: string[];
  joined: string;
}

const MIN_FUZZY_LENGTH = 4;

export function prepareLexicon(entries: LexiconEntry[]): PreparedAlias[] {
  const seen = new Set<string>();
  const out: PreparedAlias[] = [];
  for (const e of entries) {
    const words = tokens(normalise(e.alias));
    const joined = words.join(" ");
    const key = `${e.cropSlug}|${joined}`;
    if (words.length === 0 || seen.has(key)) continue;
    seen.add(key);
    out.push({ cropSlug: e.cropSlug, words, joined });
  }
  // Longer aliases first, so "हरी मिर्च" is preferred to "मिर्च" at the same place.
  return out.sort((a, b) => b.words.length - a.words.length);
}

/** Levenshtein distance on code points, stopping early above 1. */
export function withinOneEdit(a: string, b: string): boolean {
  const x = [...a];
  const y = [...b];
  if (Math.abs(x.length - y.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (x.length > y.length) i += 1;
    else if (y.length > x.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  return edits + (x.length - i) + (y.length - j) <= 1;
}

export function matchCrop(sentence: string[], lexicon: PreparedAlias[]): CropMatch | null {
  // Exact: the earliest position wins; at one position, the longest alias.
  for (let start = 0; start < sentence.length; start += 1) {
    for (const a of lexicon) {
      const end = start + a.words.length;
      if (end > sentence.length) continue;
      if (a.words.every((w, k) => sentence[start + k] === w)) return { cropSlug: a.cropSlug, how: "exact", start, end };
    }
  }

  // Near: single-word aliases against single tokens, and multi-word aliases against the same
  // number of tokens joined (recognisers split and join compound words: "फूलगोभी" / "फूल गोभी").
  for (let start = 0; start < sentence.length; start += 1) {
    const found = new Map<string, CropMatch>();
    for (const a of lexicon) {
      if ([...a.joined].length < MIN_FUZZY_LENGTH) continue;
      for (const width of new Set([1, a.words.length])) {
        const end = start + width;
        if (end > sentence.length) continue;
        const candidate = sentence.slice(start, end).join(width === 1 ? "" : " ");
        const target = width === 1 ? a.joined.replace(/ /g, "") : a.joined;
        if ([...candidate].length >= MIN_FUZZY_LENGTH && withinOneEdit(candidate, target)) {
          if (!found.has(a.cropSlug)) found.set(a.cropSlug, { cropSlug: a.cropSlug, how: "fuzzy", start, end });
        }
      }
    }
    if (found.size === 1) return [...found.values()][0]!;
    if (found.size > 1) return null;
  }
  return null;
}
