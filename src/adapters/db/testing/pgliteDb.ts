import { existsSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { QueryCounter } from "../queryCounter";
import { drizzleCasing, type Db } from "../types";

const migrationsFolder = path.resolve(import.meta.dirname, "../../../../drizzle/migrations");

/**
 * One in-process Postgres per test worker, migrated once. Booting PGlite costs about 1.5 s and
 * emptying every table about 25 ms, so the adapter test files share one instance: they run in
 * a single worker without isolation (vitest.config.mts, project "adapters").
 */
let shared: Promise<{ client: PGlite; truncateAll: string }> | undefined;

async function boot() {
  const client = new PGlite();
  if (existsSync(path.join(migrationsFolder, "meta", "_journal.json"))) {
    await migrate(drizzle({ client, casing: drizzleCasing }), { migrationsFolder });
  }
  const tables = await client.query<{ name: string }>(
    "select quote_ident(tablename) as name from pg_tables where schemaname = 'public' order by tablename",
  );
  const names = tables.rows.map((t) => t.name);
  const truncateAll = names.length > 0 ? `truncate ${names.join(", ")} restart identity cascade` : "select 1";
  return { client, truncateAll };
}

/**
 * Test-only: an empty Postgres with the real migrations applied, so repository, contract and
 * query-count tests run in CI without a database secret. Each call empties every table and
 * restarts identities, so a test sees a fresh database; callers use one at a time.
 * `close` is kept for callers and does nothing: the shared instance ends with the worker.
 */
export async function createTestDb(): Promise<{ db: Db; counter: QueryCounter; close: () => Promise<void> }> {
  shared ??= boot();
  const { client, truncateAll } = await shared;
  await client.exec(truncateAll);
  const counter = new QueryCounter();
  const db = drizzle({ client, casing: drizzleCasing, logger: counter });
  return { db, counter, close: async () => {} };
}
