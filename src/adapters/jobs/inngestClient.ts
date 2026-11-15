import { Inngest } from "inngest";

export type InngestOptions = {
  appId: string;
  /** True only under `pnpm dev`: talks to the local dev server and skips signature checks. */
  isDev: boolean;
  /** Verifies Inngest's calls on deployed copies. */
  signingKey?: string;
};

/**
 * Inngest v4 client. v4 defaults to cloud mode, so local development sets `isDev` in code
 * rather than through an extra INNGEST_DEV variable (docs/06 rule 1). Cron-only functions
 * send no events, so no event key is needed.
 */
export function createInngest(options: InngestOptions): Inngest {
  return new Inngest({ id: options.appId, isDev: options.isDev, signingKey: options.signingKey });
}
