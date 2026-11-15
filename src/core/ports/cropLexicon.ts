/** One way of saying or writing a crop's name (crop_aliases, plus the crop's own Hindi name). */
export interface LexiconEntry {
  cropSlug: string;
  alias: string;
}

export interface CropLexicon {
  /** One statement (or a cached copy): every alias of every crop. */
  entries(): Promise<LexiconEntry[]>;
}
