import { eq } from "drizzle-orm";
import type { TtsCacheEntry, TtsCacheRepo } from "@/core/ports/ttsCacheRepo";
import { ttsCache } from "./schema";
import type { Db } from "./types";

export class DrizzleTtsCacheRepo implements TtsCacheRepo {
  constructor(private readonly db: Db) {}

  async find(hash: string): Promise<string | null> {
    const [row] = await this.db.select({ url: ttsCache.blobUrl }).from(ttsCache).where(eq(ttsCache.hash, hash)).limit(1);
    return row?.url ?? null;
  }

  async save(e: TtsCacheEntry): Promise<void> {
    await this.db
      .insert(ttsCache)
      .values({ hash: e.hash, mime: e.mime, blobUrl: e.url, text: e.text, voice: e.voice })
      .onConflictDoNothing({ target: ttsCache.hash });
  }
}

export class InMemoryTtsCacheRepo implements TtsCacheRepo {
  readonly rows = new Map<string, TtsCacheEntry>();

  async find(hash: string): Promise<string | null> {
    return this.rows.get(hash)?.url ?? null;
  }

  async save(e: TtsCacheEntry): Promise<void> {
    if (!this.rows.has(e.hash)) this.rows.set(e.hash, { ...e });
  }
}
