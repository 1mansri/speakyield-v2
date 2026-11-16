import { and, asc, count, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import type { EarlyAccessInterest, EarlyAccessRequest, EarlyAccessRole, PageLanguage } from "@/core/domain/earlyAccess";
import type { EarlyAccessRepo } from "@/core/ports/earlyAccessRepo";
import { earlyAccessRequests as t } from "./schema";
import type { Db } from "./types";

export class DrizzleEarlyAccessRepo implements EarlyAccessRepo {
  constructor(private readonly db: Db) {}

  async save(r: EarlyAccessRequest, senderKey: string): Promise<void> {
    await this.db
      .insert(t)
      .values({
        requestId: r.requestId,
        name: r.name,
        contactKind: r.contact.kind,
        contact: r.contact.value,
        role: r.role,
        interests: r.interests,
        message: r.message,
        language: r.language,
        senderKey,
        createdAt: new Date(r.receivedAt),
      })
      .onConflictDoNothing({ target: t.requestId });
  }

  async countSince(senderKey: string, since: string): Promise<number> {
    const [row] = await this.db
      .select({ n: count() })
      .from(t)
      .where(and(eq(t.senderKey, senderKey), gte(t.createdAt, new Date(since))));
    return row?.n ?? 0;
  }

  async pending(limit: number, maxAttempts: number): Promise<EarlyAccessRequest[]> {
    const rows = await this.db
      .select()
      .from(t)
      .where(and(isNull(t.deliveredAt), lt(t.attempts, maxAttempts)))
      .orderBy(asc(t.createdAt))
      .limit(limit);
    return rows.map((r) => ({
      requestId: r.requestId,
      name: r.name,
      contact: r.contactKind === "email" ? { kind: "email" as const, value: r.contact } : { kind: "phone" as const, value: r.contact },
      role: r.role as EarlyAccessRole,
      interests: r.interests as EarlyAccessInterest[],
      message: r.message,
      language: r.language as PageLanguage,
      receivedAt: r.createdAt.toISOString(),
    }));
  }

  async markDelivered(requestIds: string[], at: string): Promise<void> {
    if (!requestIds.length) return;
    await this.db.update(t).set({ deliveredAt: new Date(at) }).where(inArray(t.requestId, requestIds));
  }

  async markFailed(requestIds: string[]): Promise<void> {
    if (!requestIds.length) return;
    await this.db
      .update(t)
      .set({ attempts: sql`${t.attempts} + 1` })
      .where(inArray(t.requestId, requestIds));
  }
}
