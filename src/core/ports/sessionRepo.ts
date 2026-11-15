export type Channel = "web" | "whatsapp" | "call";

export interface SessionRecord {
  id: string;
  channel: Channel;
  villageId: number | null;
  /** The dialogue state as stored (core/dialogue parses it); `{}` for a new session. */
  state: unknown;
}

export interface NewSession {
  id: string;
  channel: Channel;
  isFirstVisit: boolean;
  /** From the link (`/app?v=…`) or the phone's memory; unknown slugs fall back. */
  villageSlug?: string;
  fallbackVillageSlug: string;
}

export interface SessionRepo {
  /** One statement: insert with the village resolved by slug. */
  create(session: NewSession): Promise<SessionRecord>;
  /** One statement, read-only: the session, or null if it does not exist. Recording a turn marks it seen. */
  find(id: string): Promise<SessionRecord | null>;
}
