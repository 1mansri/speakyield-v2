import { existsSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { QueryCounter } from "../queryCounter";
import { drizzleCasing, type Db } from "../types";

const migrationsFolder = path.resolve(import.meta.dirname, "../../../../drizzle/migrations");

/**
 * Test-only: an in-process Postgres with the real migrations applied, so repository,
 * contract and query-count tests run in CI without a database secret.
 */
export async function createTestDb(): Promise<{ db: Db; counter: QueryCounter; close: () => Promise<void> }> {
  const client = new PGlite();
  const counter = new QueryCounter();
  const db = drizzle({ client, casing: drizzleCasing, logger: counter });
  if (existsSync(path.join(migrationsFolder, "meta", "_journal.json"))) {
    await migrate(db, { migrationsFolder });
  }
  counter.reset();
  return { db, counter, close: () => client.close() };
}
