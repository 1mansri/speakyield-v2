/**
 * Counts requests per key in fixed windows. One statement, and atomic: two requests at the same
 * moment can never both see the same count (a row-level upsert, not a read then a write).
 */
export interface RateLimiter {
  /** Counts one more hit for each key in the window that starts at `windowStart` (ISO time) and
   *  returns each key's count including this hit, in the order given. */
  hit(keys: string[], windowStart: string): Promise<number[]>;
}
