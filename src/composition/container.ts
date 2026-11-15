import { createDb } from "@/adapters/db/client";
import { DrizzleFeedReferenceRepo } from "@/adapters/db/feedReferenceRepo";
import { DrizzlePriceWriter } from "@/adapters/db/priceWriter";
import type { Db } from "@/adapters/db/types";
import { pricesRefreshDaily } from "@/adapters/jobs/functions/pricesRefreshDaily";
import { createInngest } from "@/adapters/jobs/inngestClient";
import { AgmarknetSource } from "@/adapters/prices/agmarknetSource";
import { systemClock } from "@/adapters/system/clock";
import { cryptoIds } from "@/adapters/system/ids";
import { consoleLogger } from "@/adapters/system/logger";
import { refreshPrices } from "@/core/usecases/refreshPrices";
import { config } from "./config";
import { readEnv, requireEnv } from "./env";

/**
 * The composition root: the only place adapters are constructed and wired to use cases
 * (CLAUDE.md rule 2). Everything is built lazily, on first use, so a missing key only
 * affects the feature that needs it, and `next build` needs no secrets.
 */
function lazy<T>(make: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= make());
}

const clock = systemClock;
const logger = consoleLogger;

const db = lazy<Db>(
  () =>
    createDb(requireEnv("DATABASE_URL"), {
      poolMax: config.db.poolMax,
      statementTimeoutMs: config.db.statementTimeoutMs,
    }).db,
);

const priceSource = lazy(
  () =>
    new AgmarknetSource({
      apiKey: requireEnv("DATA_GOV_API_KEY"),
      baseUrl: config.agmarknet.baseUrl,
      dailyResourceId: config.agmarknet.dailyResourceId,
      historyResourceId: config.agmarknet.historyResourceId,
      pageSize: config.agmarknet.pageSize,
      maxPages: config.agmarknet.maxPages,
      timeoutMs: config.agmarknet.timeoutMs,
    }),
);

const refreshPricesNow = () =>
  refreshPrices({
    source: priceSource(),
    reference: new DrizzleFeedReferenceRepo(db()),
    writer: new DrizzlePriceWriter(db()),
    clock,
    logger,
    state: config.agmarknet.state,
    days: config.agmarknet.refreshDays,
  });

const jobs = lazy(() => {
  const env = readEnv();
  const inngest = createInngest({
    appId: config.jobs.appId,
    isDev: env.NODE_ENV === "development",
    signingKey: env.INNGEST_SIGNING_KEY,
  });
  return { inngest, functions: [pricesRefreshDaily(inngest, config.jobs.pricesRefreshCron, refreshPricesNow)] };
});

export const container = {
  clock,
  ids: cryptoIds,
  logger,
  db,
  priceSource,
  refreshPrices: refreshPricesNow,
  jobs,
};
