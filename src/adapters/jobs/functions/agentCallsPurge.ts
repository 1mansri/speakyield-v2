import { cron, type Inngest } from "inngest";

/**
 * `agent-calls-purge`: deletes phone-agent transcripts and tool replies older than 30 days
 * (docs/04 Part B, D48 c). Consents are kept apart and are not touched. One step, one use case
 * (CLAUDE.md rule 11); repeating it changes nothing.
 */
export function agentCallsPurge(inngest: Inngest, schedule: string, purge: () => Promise<{ purged: number }>) {
  return inngest.createFunction(
    { id: "agent-calls-purge", name: "Delete agent call transcripts after 30 days", retries: 2, triggers: [cron(schedule)] },
    async ({ step }) => step.run("purge-agent-calls", purge),
  );
}
