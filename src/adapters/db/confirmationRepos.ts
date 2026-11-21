import { and, count, eq, gt, gte, isNull } from "drizzle-orm";
import type { ConfirmationRepo, PendingConfirmation, UseResult } from "@/core/ports/confirmationRepo";
import type { PhoneConfirmation, PhoneConfirmationRepo, PhoneConfirmationStatus, WebRegistration } from "@/core/ports/phoneConfirmationRepo";
import type { SealedPhone } from "@/core/ports/phoneVault";
import { pendingConfirmations, phoneConfirmations } from "./schema";
import type { Db } from "./types";

/** Read-back tokens (D49 b); `use` is one atomic update, plus one read when the token is not fresh. */
export class DrizzleConfirmationRepo implements ConfirmationRepo {
  constructor(private readonly db: Db) {}

  async create(c: PendingConfirmation): Promise<void> {
    await this.db.insert(pendingConfirmations).values({
      token: c.token,
      kind: c.kind,
      actorKind: c.actorKind,
      actorId: c.actorId,
      payload: c.payload,
      expiresAt: new Date(c.expiresAt),
    });
  }

  async use(token: string, actorId: string, now: string): Promise<UseResult> {
    const at = new Date(now);
    const [fresh] = await this.db
      .update(pendingConfirmations)
      .set({ usedAt: at })
      .where(and(eq(pendingConfirmations.token, token), eq(pendingConfirmations.actorId, actorId), isNull(pendingConfirmations.usedAt), gt(pendingConfirmations.expiresAt, at)))
      .returning({ payload: pendingConfirmations.payload });
    if (fresh) return { status: "fresh", payload: fresh.payload };
    const [row] = await this.db
      .select({ usedAt: pendingConfirmations.usedAt, payload: pendingConfirmations.payload })
      .from(pendingConfirmations)
      .where(and(eq(pendingConfirmations.token, token), eq(pendingConfirmations.actorId, actorId)));
    if (!row) return { status: "unknown" };
    return row.usedAt ? { status: "used", payload: row.payload } : { status: "expired" };
  }
}

type PhoneRow = typeof phoneConfirmations.$inferSelect;

const toConfirmation = (r: PhoneRow, now: Date): PhoneConfirmation => ({
  id: r.id,
  phoneHash: r.phoneHash,
  phoneCiphertext: r.phone,
  registration: r.registration as WebRegistration,
  attemptId: r.attemptId,
  status: r.status === "calling" && r.expiresAt <= now ? "expired" : (r.status as PhoneConfirmationStatus),
  farmerId: r.farmerId,
  expiresAt: r.expiresAt.toISOString(),
  createdAt: r.createdAt.toISOString(),
});

/** A website farmer's number, confirmed by the agent's call (D48 c); one statement per method. */
export class DrizzlePhoneConfirmationRepo implements PhoneConfirmationRepo {
  constructor(private readonly db: Db) {}

  async create(row: { id: string; phone: SealedPhone; registration: WebRegistration; expiresAt: string; createdAt: string }): Promise<void> {
    await this.db.insert(phoneConfirmations).values({
      id: row.id,
      phone: row.phone.ciphertext,
      phoneHash: row.phone.hash,
      registration: row.registration,
      expiresAt: new Date(row.expiresAt),
      createdAt: new Date(row.createdAt),
    });
  }

  async byId(id: string, now: string): Promise<PhoneConfirmation | null> {
    const [row] = await this.db.select().from(phoneConfirmations).where(eq(phoneConfirmations.id, id));
    return row ? toConfirmation(row, new Date(now)) : null;
  }

  async countSince(phoneHash: string, since: string): Promise<number> {
    const [row] = await this.db
      .select({ n: count() })
      .from(phoneConfirmations)
      .where(and(eq(phoneConfirmations.phoneHash, phoneHash), gte(phoneConfirmations.createdAt, new Date(since))));
    return row?.n ?? 0;
  }

  async setAttempt(id: string, attemptId: string): Promise<void> {
    await this.db.update(phoneConfirmations).set({ attemptId }).where(eq(phoneConfirmations.id, id));
  }

  async fail(id: string): Promise<void> {
    await this.db.update(phoneConfirmations).set({ status: "failed" }).where(and(eq(phoneConfirmations.id, id), eq(phoneConfirmations.status, "calling")));
  }

  async failAttempt(attemptId: string): Promise<void> {
    await this.db
      .update(phoneConfirmations)
      .set({ status: "failed" })
      .where(and(eq(phoneConfirmations.attemptId, attemptId), eq(phoneConfirmations.status, "calling")));
  }

  async confirm(id: string, farmerId: string, now: string): Promise<boolean> {
    const at = new Date(now);
    const rows = await this.db
      .update(phoneConfirmations)
      .set({ status: "confirmed", farmerId, confirmedAt: at })
      .where(and(eq(phoneConfirmations.id, id), eq(phoneConfirmations.status, "calling"), gt(phoneConfirmations.expiresAt, at)))
      .returning({ id: phoneConfirmations.id });
    return rows.length > 0;
  }
}
