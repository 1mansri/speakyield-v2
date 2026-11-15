export interface TtsCacheEntry {
  hash: string;
  mime: string;
  url: string;
  text: string;
  voice: string;
}

/** The hash → audio address index (tts_cache). */
export interface TtsCacheRepo {
  /** One statement. */
  find(hash: string): Promise<string | null>;
  /** One statement; a hash already present is left as it is. */
  save(entry: TtsCacheEntry): Promise<void>;
}
