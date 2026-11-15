import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createTestDb } from "./testing/pgliteDb";

describe("QueryCounter", () => {
  it("counts each statement a piece of work sends, and only that work", async () => {
    const { db, counter, close } = await createTestDb();
    await db.execute(sql`select 1`);
    const { count, result } = await counter.measure(async () => {
      await db.execute(sql`select 1`);
      await db.execute(sql`select 2`);
      return "measured";
    });
    expect(result).toBe("measured");
    expect(count).toBe(2);
    await close();
  });

  it("catches an N+1: a query per row is counted per row", async () => {
    const { db, counter, close } = await createTestDb();
    const { count } = await counter.measure(async () => {
      for (const n of [1, 2, 3]) await db.execute(sql`select ${n}`);
    });
    expect(count).toBe(3);
    await close();
  });
});
