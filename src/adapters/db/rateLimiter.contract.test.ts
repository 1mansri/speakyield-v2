import { describe, expect, it } from "vitest";
import type { RateLimiter } from "@/core/ports/rateLimiter";
import { InMemoryRateLimiter } from "./inMemoryRateLimiter";
import { DrizzleRateLimiter } from "./rateLimiter";
import { createTestDb } from "./testing/pgliteDb";

const harnesses: Record<string, () => Promise<{ limiter: RateLimiter; queries?: () => number }>> = {
  drizzle: async () => {
    const { db, counter } = await createTestDb();
    return { limiter: new DrizzleRateLimiter(db), queries: () => counter.count };
  },
  "in-memory": async () => ({ limiter: new InMemoryRateLimiter() }),
};

const HOUR = "2026-11-17T06:00:00.000Z";
const NEXT = "2026-11-17T07:00:00.000Z";

describe.each(Object.entries(harnesses))("RateLimiter contract: %s", (_name, make) => {
  it("counts each key in its window, in the order given, in one statement", async () => {
    const { limiter, queries } = await make();
    const before = queries?.() ?? 0;
    expect(await limiter.hit(["a", "all"], HOUR)).toEqual([1, 1]);
    if (queries) expect(queries() - before).toBe(1);
    expect(await limiter.hit(["b", "all"], HOUR)).toEqual([1, 2]);
    expect(await limiter.hit(["a", "all"], HOUR)).toEqual([2, 3]);
  });

  it("starts again in a new window", async () => {
    const { limiter } = await make();
    await limiter.hit(["a"], HOUR);
    expect(await limiter.hit(["a"], NEXT)).toEqual([1]);
  });

  it("counts hits that arrive at the same moment exactly", async () => {
    const { limiter } = await make();
    const all = await Promise.all(Array.from({ length: 6 }, () => limiter.hit(["a"], HOUR)));
    expect(all.map(([n]) => n).sort((x, y) => (x ?? 0) - (y ?? 0))).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
