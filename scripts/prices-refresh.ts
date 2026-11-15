import { parseArgs } from "node:util";
import { z } from "zod";
import { config } from "../src/composition/config";
import { container } from "../src/composition/container";
import { PriceRefreshIncomplete } from "../src/core/usecases/refreshPrices";

/**
 * `pnpm prices:refresh`: runs the same use case as the daily Inngest job, by hand.
 * `pnpm prices:refresh --days 60` reads further back once (a backfill); the daily job keeps
 * `config.agmarknet.refreshDays`. The write is an upsert, so overlapping runs are harmless.
 */
const { values } = parseArgs({ options: { days: { type: "string" } } });
const days = z.coerce
  .number()
  .int()
  .min(1)
  .max(config.agmarknet.maxRefreshDays)
  .default(config.agmarknet.refreshDays)
  .safeParse(values.days);
if (!days.success) {
  console.error(`--days must be a whole number from 1 to ${config.agmarknet.maxRefreshDays}.`);
  process.exit(2);
}

container
  .refreshPrices(days.data)
  .then((summary) => {
    console.log(JSON.stringify(summary, null, 2));
    process.exit(0);
  })
  .catch((error: unknown) => {
    if (error instanceof PriceRefreshIncomplete) console.log(JSON.stringify(error.summary, null, 2));
    console.error(error instanceof Error ? error.message : "Price refresh failed.");
    process.exit(1);
  });
