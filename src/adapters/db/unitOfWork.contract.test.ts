import { sql } from "drizzle-orm";
import { pgTable, text } from "drizzle-orm/pg-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { UnitOfWork } from "@/core/ports/unitOfWork";
import { InMemoryUnitOfWork, type Snapshottable } from "./inMemoryUnitOfWork";
import { createTestDb } from "./testing/pgliteDb";
import type { Db } from "./types";
import { DrizzleUnitOfWork } from "./unitOfWork";

/** A tiny store with a uniqueness rule, so both a thrown error and a constraint can be tested. */
type Probe = { add(value: string): Promise<void>; list(): Promise<string[]> };
type Harness = { uow: UnitOfWork<{ probe: Probe }>; probe: Probe; close?: () => Promise<void> };

const probeTable = pgTable("uow_probe", { value: text().primaryKey() });

function drizzleProbe(db: Db): Probe {
  return {
    add: async (value) => {
      await db.insert(probeTable).values({ value });
    },
    list: async () => {
      const rows = await db.select().from(probeTable).orderBy(probeTable.value);
      return rows.map((r) => r.value);
    },
  };
}

function memoryProbe(): Probe & Snapshottable {
  let values: string[] = [];
  return {
    add: async (v) => {
      if (values.includes(v)) throw new Error(`duplicate ${v}`);
      values = [...values, v];
    },
    list: async () => [...values].sort(),
    snapshot: () => {
      const saved = values;
      return () => {
        values = saved;
      };
    },
  };
}

const harnesses: Record<string, () => Promise<Harness>> = {
  drizzle: async () => {
    const { db, close } = await createTestDb();
    await db.execute(sql`create table uow_probe (value text primary key)`);
    return { uow: new DrizzleUnitOfWork(db, (tx) => ({ probe: drizzleProbe(tx) })), probe: drizzleProbe(db), close };
  },
  "in-memory": async () => {
    const probe = memoryProbe();
    return { uow: new InMemoryUnitOfWork({ probe }, [probe]), probe };
  },
};

for (const [name, make] of Object.entries(harnesses)) {
  describe(`UnitOfWork contract: ${name}`, () => {
    let h: Harness;
    beforeAll(async () => {
      h = await make();
    });
    afterAll(async () => h.close?.());

    it("keeps every write when the work succeeds", async () => {
      const result = await h.uow.run(async ({ probe }) => {
        await probe.add("a");
        await probe.add("b");
        return "done";
      });
      expect(result).toBe("done");
      expect(await h.probe.list()).toEqual(["a", "b"]);
    });

    it("keeps no write when the work throws part-way", async () => {
      await expect(
        h.uow.run(async ({ probe }) => {
          await probe.add("c");
          throw new Error("second step failed");
        }),
      ).rejects.toThrow("second step failed");
      expect(await h.probe.list()).toEqual(["a", "b"]);
    });

    it("keeps no write when a uniqueness rule fails part-way", async () => {
      await expect(
        h.uow.run(async ({ probe }) => {
          await probe.add("d");
          await probe.add("a");
        }),
      ).rejects.toThrow();
      expect(await h.probe.list()).toEqual(["a", "b"]);
    });
  });
}
