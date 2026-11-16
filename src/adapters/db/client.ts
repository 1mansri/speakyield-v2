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
    connectionString: explicitSslMode(connectionString),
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
  const parsed = new URL(explicitSslMode(url));
  parsed.hostname = parsed.hostname.replace("-pooler.", ".");
  return parsed.toString();
}

/** sslmodes that pg v8 already treats as `verify-full`, and that pg v9 will weaken to libpq semantics. */
const VERIFY_FULL_ALIASES = new Set(["prefer", "require", "verify-ca"]);

/**
 * Neon hands out `sslmode=require`. pg v8 treats it as `verify-full` but warns that v9 will
 * weaken it. Stating `verify-full` keeps today's certificate check and silences the warning.
 * Any other mode, or none (a local database), is left as it is.
 */
export function explicitSslMode(url: string): string {
  const parsed = new URL(url);
  const mode = parsed.searchParams.get("sslmode");
  if (mode === null || !VERIFY_FULL_ALIASES.has(mode)) return url;
  parsed.searchParams.set("sslmode", "verify-full");
  return parsed.toString();
}
