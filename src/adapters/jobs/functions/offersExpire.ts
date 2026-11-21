import { cron, type Inngest } from "inngest";

/**
 * `offers-expire`: marks buyers' offers that have run out as expired (B2). Housekeeping only: every
 * read already ignores an offer past its time, so nothing waits on this. One step, one use case
 * (CLAUDE.md rule 11); repeating it changes nothing.
 */
export function offersExpire(inngest: Inngest, schedule: string, expire: () => Promise<{ expired: number }>) {
  return inngest.createFunction(
    { id: "offers-expire", name: "Mark run-out buyer offers expired", retries: 2, triggers: [cron(schedule)] },
    async ({ step }) => step.run("expire-offers", expire),
  );
}
