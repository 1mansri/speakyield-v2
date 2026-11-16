import { sql } from "drizzle-orm";
import { z } from "zod";
import type { RateLimiter } from "@/core/ports/rateLimiter";
import { rowsOf } from "./rows";
import type { Db } from "./types";

const row = z.object({ key: z.string(), count: z.coerce.number() });

/** `rate_limits` as a counter: one upsert per call, so concurrent hits are counted exactly. */
export class DrizzleRateLimiter implements RateLimiter {
  constructor(private readonly db: Db) {}

  async hit(keys: string[], windowStart: string): Promise<number[]> {
    if (!keys.length) return [];
    const list = sql.join(
      keys.map((k) => sql`${k}`),
      sql`, `,
    );
    const result = await this.db.execute(sql`
      insert into rate_limits (key, window_start, count)
      select k, ${windowStart}::timestamptz, 1 from unnest(array[${list}]::text[]) as k
      on conflict (key, window_start) do update set count = rate_limits.count + 1
      returning key, count
    `);
    const counts = new Map(rowsOf(result).map((r) => row.parse(r)).map((r) => [r.key, r.count]));
    return keys.map((k) => counts.get(k) ?? 0);
  }
}
