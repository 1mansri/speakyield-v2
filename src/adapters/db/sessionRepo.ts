import { eq, sql } from "drizzle-orm";
import type { NewSession, SessionRecord, SessionRepo } from "@/core/ports/sessionRepo";
import { sessions } from "./schema";
import type { Db } from "./types";

const returned = { id: sessions.id, channel: sessions.channel, villageId: sessions.villageId };

export class DrizzleSessionRepo implements SessionRepo {
  constructor(private readonly db: Db) {}

  async create(s: NewSession): Promise<SessionRecord> {
    const villageId = sql<number | null>`coalesce(
      (select id from villages where slug = ${s.villageSlug ?? null}),
      (select id from villages where slug = ${s.fallbackVillageSlug}))`;
    const [row] = await this.db
      .insert(sessions)
      .values({ id: s.id, channel: s.channel, isFirstVisit: s.isFirstVisit, villageId })
      .returning(returned);
    return row!;
  }

  async touch(id: string): Promise<SessionRecord | null> {
    const [row] = await this.db.update(sessions).set({ lastSeenAt: sql`now()` }).where(eq(sessions.id, id)).returning(returned);
    return row ?? null;
  }
}
