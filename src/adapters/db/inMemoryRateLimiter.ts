import type { RateLimiter } from "@/core/ports/rateLimiter";

/** The rate limiter in memory; passes the same contract test as the Drizzle one. */
export class InMemoryRateLimiter implements RateLimiter {
  private readonly counts = new Map<string, number>();

  async hit(keys: string[], windowStart: string): Promise<number[]> {
    return keys.map((k) => {
      const id = `${k}@${windowStart}`;
      const n = (this.counts.get(id) ?? 0) + 1;
      this.counts.set(id, n);
      return n;
    });
  }
}
