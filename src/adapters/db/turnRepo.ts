import { and, eq, sql } from "drizzle-orm";
import type { TurnRecord, TurnRepo } from "@/core/ports/turnRepo";
import type { TurnResponse } from "@/core/replies/turnResponse";
import { sessions, turns } from "./schema";
import type { Db } from "./types";

export class DrizzleTurnRepo implements TurnRepo {
  constructor(private readonly db: Db) {}

  async find(sessionId: string, clientTurnId: string): Promise<TurnResponse | null> {
    const [row] = await this.db
      .select({ response: turns.response })
      .from(turns)
      .where(and(eq(turns.sessionId, sessionId), eq(turns.clientTurnId, clientTurnId)))
      .limit(1);
    if (!row) return null;
    // Turns stored before the trace moved out of the response (D37) still carry it: drop it.
    const { trace: _trace, ...response } = row.response as TurnResponse & { trace?: unknown };
    return response;
  }

  /**
   * Backed by unique (session_id, client_turn_id): a concurrent duplicate inserts nothing.
   * A data-modifying CTE: the session's last_seen_at and dialogue state change only when the turn
   * row is inserted, and all of it happens in one statement.
   */
  async record({ sessionState, ...turn }: TurnRecord): Promise<boolean> {
    const inserted = this.db.$with("inserted").as(
      this.db
        .insert(turns)
        .values(turn)
        .onConflictDoNothing({ target: [turns.sessionId, turns.clientTurnId] })
        .returning({ id: turns.id }),
    );
    const seen = await this.db
      .with(inserted)
      .update(sessions)
      .set({ lastSeenAt: sql`now()`, state: sessionState })
      .where(and(eq(sessions.id, turn.sessionId), sql`exists (select 1 from ${inserted})`))
      .returning({ id: sessions.id });
    return seen.length === 1;
  }
}
