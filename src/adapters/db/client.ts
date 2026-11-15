import { attachDatabasePool } from "@vercel/functions";
import type { Logger as DrizzleLogger } from "drizzle-orm/logger";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { drizzleCasing, type Db } from "./types";

export type DbOptions = { poolMax: number; statementTimeoutMs: number; logger?: DrizzleLogger };

/**
 * TCP pool through `pg`: supports interactive transactions (UnitOfWork) on Vercel and in the
 * Docker image alike. Neon's current guidance for Vercel Fluid compute is a `pg` pool with
 * `attachDatabasePool`, which lets idle connections close before the instance is suspended;
 * outside Vercel it has no effect.
 */
export function createDb(connectionString: string, options: DbOptions): { db: Db; pool: Pool } {
  const pool = new Pool({
    connectionString,
    max: options.poolMax,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 10_000,
    statement_timeout: options.statementTimeoutMs,
  });
  attachDatabasePool(pool);
  const db = drizzle({ client: pool, casing: drizzleCasing, logger: options.logger });
  return { db, pool };
}

/**
 * Neon recommends the direct (unpooled) address for migrations. The direct host is the
 * pooled host without `-pooler`, so one DATABASE_URL serves both (docs/06 rule 2).
 */
export function directConnectionString(url: string): string {
  const parsed = new URL(url);
  parsed.hostname = parsed.hostname.replace("-pooler.", ".");
  return parsed.toString();
}
