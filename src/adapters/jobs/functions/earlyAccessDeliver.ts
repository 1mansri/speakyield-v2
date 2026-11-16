import { cron, type Inngest } from "inngest";
import type { DeliverySummary } from "@/core/usecases/deliverEarlyAccess";

/**
 * `early-access-deliver`: every few minutes, emails the early-access requests the landing page has
 * saved and not yet sent (D44). One step, one use case (CLAUDE.md rule 11); the use case is safe to
 * repeat, so Inngest's retries never send an email twice. A cron needs no event key.
 */
export function earlyAccessDeliver(inngest: Inngest, schedule: string, deliver: () => Promise<DeliverySummary>) {
  return inngest.createFunction(
    { id: "early-access-deliver", name: "Email early-access requests", retries: 2, triggers: [cron(schedule)] },
    async ({ step }) => step.run("deliver-early-access", deliver),
  );
}
