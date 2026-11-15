export interface IdGenerator {
  /** Random, unguessable, at least 128 bits (session ids). */
  secureId(): string;
  /** Unique id for rows such as turns. */
  uuid(): string;
}
