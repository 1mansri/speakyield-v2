import type { IdGenerator } from "../ports/idGenerator";
import type { Channel, SessionRecord, SessionRepo } from "../ports/sessionRepo";

export interface StartSessionDeps {
  sessions: SessionRepo;
  ids: IdGenerator;
  defaultVillageSlug: string;
}

/** A random, anonymous session; the village comes from the link or the phone's memory. */
export function startSession(
  deps: StartSessionDeps,
  input: { channel: Channel; isFirstVisit: boolean; villageSlug?: string },
): Promise<SessionRecord> {
  return deps.sessions.create({
    id: deps.ids.secureId(),
    channel: input.channel,
    isFirstVisit: input.isFirstVisit,
    villageSlug: input.villageSlug,
    fallbackVillageSlug: deps.defaultVillageSlug,
  });
}
