import { and, eq } from "drizzle-orm";
import type { TurnRecord, TurnRepo } from "@/core/ports/turnRepo";
import type { TurnResponse } from "@/core/replies/turnResponse";
import { turns } from "./schema";
import type { Db } from "./types";

export class DrizzleTurnRepo implements TurnRepo {
  constructor(private readonly db: Db) {}

  async find(sessionId: string, clientTurnId: string): Promise<TurnResponse | null> {
    const [row] = await this.db
      .select({ response: turns.response })
      .from(turns)
      .where(and(eq(turns.sessionId, sessionId), eq(turns.clientTurnId, clientTurnId)))
      .limit(1);
    return row?.response ?? null;
  }

  /** Backed by unique (session_id, client_turn_id): a concurrent duplicate inserts nothing. */
  async record(turn: TurnRecord): Promise<boolean> {
    const inserted = await this.db
      .insert(turns)
      .values(turn)
      .onConflictDoNothing({ target: [turns.sessionId, turns.clientTurnId] })
      .returning({ id: turns.id });
    return inserted.length === 1;
  }
}
