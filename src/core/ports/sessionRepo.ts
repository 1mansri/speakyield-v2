export type Channel = "web" | "whatsapp" | "call";

export interface SessionRecord {
  id: string;
  channel: Channel;
  villageId: number | null;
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
  /** One statement: mark the session seen and return it; null if it does not exist. */
  touch(id: string): Promise<SessionRecord | null>;
}
