import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

/** Any Drizzle Postgres database or transaction: node-postgres in the app, PGlite in tests. */
export type Db = PgDatabase<PgQueryResultHKT>;

/** Shared Drizzle option: TypeScript camelCase keys map to snake_case columns. */
export const drizzleCasing = "snake_case" as const;
