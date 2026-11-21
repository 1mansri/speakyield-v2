import type { NumberMismatch } from "../understanding/numbersSaid";

/** A phone-agent tool's reply (docs/04 Part B): `say` is read as given; `data` holds no phone numbers. */
export interface AgentReply {
  ok: boolean;
  say: string;
  data: Record<string, string | number | boolean | null>;
}

export interface ToolCallLog {
  id: string;
  interactionId: string;
  tool: string;
  /** Without the caller's number. */
  request: Record<string, unknown>;
  reply: AgentReply;
  ms: number;
  createdAt: string;
}

export interface CallRecord {
  id: string;
  interactionId: string;
  direction: "inbound" | "outbound";
  role: "farmer" | "buyer" | "partner" | "unknown";
  actorId: string | null;
  startedAt: string;
  durationS: number;
  transcript: { role: "agent" | "user"; text: string }[];
  numberCheck: "ok" | "mismatch" | "not_checked";
  mismatches: NumberMismatch[];
}

export type CallWithTools = CallRecord & { tools: Pick<ToolCallLog, "tool" | "request" | "reply" | "ms" | "createdAt">[] };

/** Calls and tool replies, for the number check and `/admin` (D49 c). Every method is one statement. */
export interface AgentCallRepo {
  logTool(entry: ToolCallLog): Promise<void>;
  /** Every `say` the agent was given in this call, oldest first. */
  saysFor(interactionId: string): Promise<string[]>;
  /** Saves the call; false when this interaction was already saved (a repeated webhook). */
  saveCall(call: CallRecord): Promise<boolean>;
  /** Newest first, started before `before` when given, each with its tool calls. */
  list(limit: number, before: string | null): Promise<CallWithTools[]>;
  /** Deletes calls and tool calls older than `before` (transcripts are kept 30 days); returns how many calls. */
  purge(before: string): Promise<number>;
}
