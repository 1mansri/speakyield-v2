import { cron, type Inngest } from "inngest";
import type { PriceSpeechSummary } from "@/core/usecases/pregeneratePriceSpeech";
import type { RefreshSummary } from "@/core/usecases/refreshPrices";

/**
 * A price refresh cron (`prices-refresh-daily`, and `prices-refresh-hourly` during market hours, D45)
 * with two steps, each calling one use case and nothing else
 * (CLAUDE.md rule 11). Step 1 copies the mandi feed; step 2 speaks every price sentence a farmer can
 * now be told, so a farmer's turn finds stored audio. Separate steps: a vendor failure in step 2 is
 * retried on its own without reading the feed again. Inngest retries each step with backoff; both use
 * cases are safe to repeat (an upsert; cache hits).
 */
export function pricesRefreshDaily(
  inngest: Inngest,
  schedule: string,
  name: { id: string; title: string },
  refresh: () => Promise<RefreshSummary>,
  speakPrices: () => Promise<PriceSpeechSummary>,
) {
  return inngest.createFunction(
    { id: name.id, name: name.title, retries: 4, triggers: [cron(schedule)] },
    async ({ step }) => {
      const prices = await step.run("refresh-prices", refresh);
      const speech = await step.run("pregenerate-price-speech", speakPrices);
      return { prices, speech };
    },
  );
}
