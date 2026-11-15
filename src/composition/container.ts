import { createDb } from "@/adapters/db/client";
import type { Db } from "@/adapters/db/types";
import { systemClock } from "@/adapters/system/clock";
import { consoleLogger } from "@/adapters/system/logger";
import { cryptoIds } from "@/adapters/system/ids";
import { config } from "./config";
import { requireEnv } from "./env";

/**
 * The composition root: the only place adapters are constructed and wired to use cases
 * (CLAUDE.md rule 2). Everything is built lazily, on first use, so a missing key only
 * affects the feature that needs it.
 */
function lazy<T>(make: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= make());
}

const db = lazy<Db>(
  () =>
    createDb(requireEnv("DATABASE_URL"), {
      poolMax: config.db.poolMax,
      statementTimeoutMs: config.db.statementTimeoutMs,
    }).db,
);

export const container = {
  clock: systemClock,
  ids: cryptoIds,
  logger: consoleLogger,
  db,
};
