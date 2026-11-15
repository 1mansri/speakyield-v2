import { cron, type Inngest } from "inngest";
import type { RefreshSummary } from "@/core/usecases/refreshPrices";

/**
 * `prices-refresh-daily`: a cron that calls the refreshPrices use case and nothing else
 * (CLAUDE.md rule 11). Inngest retries with backoff when data.gov.in is slow or down;
 * the use case is an upsert, so a retry is harmless.
 */
export function pricesRefreshDaily(inngest: Inngest, schedule: string, refresh: () => Promise<RefreshSummary>) {
  return inngest.createFunction(
    { id: "prices-refresh-daily", name: "Daily mandi price refresh", retries: 4, triggers: [cron(schedule)] },
    async ({ step }) => step.run("refresh-prices", refresh),
  );
}
