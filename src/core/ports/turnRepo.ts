import type { TurnResponse } from "../replies/turnResponse";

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
}

export interface TurnRepo {
  /** The stored response for a turn already answered, so a retry gets the same answer. */
  find(sessionId: string, clientTurnId: string): Promise<TurnResponse | null>;
  /** Inserts the turn; false if this (session, clientTurnId) was already recorded. */
  record(turn: TurnRecord): Promise<boolean>;
}
