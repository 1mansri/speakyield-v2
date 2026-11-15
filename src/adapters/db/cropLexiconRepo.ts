import { sql } from "drizzle-orm";
import { z } from "zod";
import type { CropLexicon, LexiconEntry } from "@/core/ports/cropLexicon";
import { rowsOf } from "./rows";
import type { Db } from "./types";

const rowSchema = z.object({ crop_slug: z.string(), alias: z.string() });

/** By crop, then alias in code-point order (independent of the database's collation). */
export function sortEntries(list: LexiconEntry[]): LexiconEntry[] {
  return [...list].sort((a, b) => (a.cropSlug === b.cropSlug ? (a.alias < b.alias ? -1 : a.alias > b.alias ? 1 : 0) : a.cropSlug < b.cropSlug ? -1 : 1));
}

/** One statement: every alias, plus each crop's own Hindi name. */
export class DrizzleCropLexicon implements CropLexicon {
  constructor(private readonly db: Db) {}

  async entries(): Promise<LexiconEntry[]> {
    const result = await this.db.execute(sql`
      select c.slug as crop_slug, a.alias from crop_aliases a join crops c on c.id = a.crop_id
      union
      select slug as crop_slug, name_hi as alias from crops
    `);
    return sortEntries(
      rowsOf(result).map((r) => {
        const row = rowSchema.parse(r);
        return { cropSlug: row.crop_slug, alias: row.alias };
      }),
    );
  }
}

/**
 * Keeps the lexicon in memory for a while: aliases change only when the seed runs, and a voice
 * turn should not pay a Mumbai–Singapore round trip for them (docs/12 §4.2, D35).
 */
export class CachedCropLexicon implements CropLexicon {
  private cached: { at: number; entries: Promise<LexiconEntry[]> } | null = null;

  constructor(
    private readonly inner: CropLexicon,
    private readonly ttlMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  entries(): Promise<LexiconEntry[]> {
    if (this.cached && this.now() - this.cached.at < this.ttlMs) return this.cached.entries;
    const entries = this.inner.entries();
    this.cached = { at: this.now(), entries };
    // A failed read is not kept: the next turn tries again.
    entries.catch(() => {
      this.cached = null;
    });
    return entries;
  }
}
