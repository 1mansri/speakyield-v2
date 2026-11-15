import type { TraceStep, TurnResponse } from "../replies/turnResponse";

export interface TurnRecord {
  id: string;
  sessionId: string;
  clientTurnId: string;
  input: "voice" | "tap" | "keypad";
  transcript: string | null;
  intent: Record<string, unknown> | null;
  understoodBy: "rule" | "llm" | "none";
  timings: Partial<Record<"stt" | "parse" | "llm" | "db" | "tts" | "total", number>>;
  sttVendor: string | null;
  outcome: string;
  response: TurnResponse;
  /** Step timings for the /admin trace; not part of `response`. */
  trace: TraceStep[];
}

export interface TurnRepo {
  /** The stored response for a turn already answered, so a retry gets the same answer. */
  find(sessionId: string, clientTurnId: string): Promise<TurnResponse | null>;
  /**
   * One statement: inserts the turn and marks its session seen, together or not at all
   * (CLAUDE.md rule 13 without a transaction's two extra round trips). False, and no write,
   * if this (session, clientTurnId) was already recorded.
   */
  record(turn: TurnRecord): Promise<boolean>;
}
