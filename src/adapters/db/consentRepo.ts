import type { ConsentRecord, ConsentRepo } from "@/core/ports/consentRepo";
import { consents } from "./schema";
import type { Db } from "./types";

export class DrizzleConsentRepo implements ConsentRepo {
  constructor(private readonly db: Db) {}

  async record(c: ConsentRecord): Promise<void> {
    await this.db
      .insert(consents)
      .values({
        subjectKind: c.subjectKind,
        subjectId: c.subjectId,
        noticeVersion: c.noticeVersion,
        channel: c.channel,
        callInteractionId: c.callInteractionId,
        givenAt: new Date(c.givenAt),
      })
      .onConflictDoNothing({ target: [consents.subjectKind, consents.subjectId, consents.noticeVersion] });
  }
}
