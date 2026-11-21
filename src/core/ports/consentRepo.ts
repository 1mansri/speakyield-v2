/**
 * A recorded agreement to a notice (D48 c). Kept apart from transcripts, which are purged after
 * 30 days, so the proof of consent outlives them.
 */
export type ConsentRecord = {
  subjectKind: "farmer" | "buyer" | "partner";
  subjectId: string;
  noticeVersion: string;
  channel: "web" | "call";
  callInteractionId: string | null;
  givenAt: string;
};

export interface ConsentRepo {
  /** One statement; recording the same subject and notice version again changes nothing. */
  record(consent: ConsentRecord): Promise<void>;
}
