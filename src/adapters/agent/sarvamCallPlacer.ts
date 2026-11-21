import { z } from "zod";
import type { IndianMobile } from "@/core/domain/phone";
import { CallNotPlacedError, type CallPlacer, type CallPurpose } from "@/core/ports/callPlacer";

/**
 * Sarvam Voice Agents instant outbound (docs.sarvam.ai/voice-agents/api/instant-outbound/create,
 * read 21 Nov 2026): POST {baseUrl}/api/outbounds/v1/orgs/{org}/workspaces/{ws}/outbounds with the
 * header `X-API-Key` (a Voice Agents key, Settings → API Key). Body: `app_config` (app id and
 * version, `connection_config` with the connection and the agent's number, `agent_variables`,
 * `app_type: "agent"`, `app_overrides.initial_language_name`), `user_config.user_phone_number`,
 * `webhook_config` (url, metadata). Response `{ attempt_id }`. No idempotency key is documented,
 * so a call is placed once per confirmation row by the use case, never retried here.
 * The instant outbound webhook is not signed (only stored webhook configs are), so its metadata
 * carries an HMAC of the confirmation id that the webhook route checks.
 */

export interface SarvamAgentIds {
  orgId: string;
  workspaceId: string;
  appId: string;
  appVersion: number;
  connectionId: string;
  agentPhoneNumber: string;
}

export interface SarvamCallPlacerOptions {
  apiKey: string;
  baseUrl: string;
  ids: SarvamAgentIds;
  /** Where Sarvam posts the call's result, and the metadata echoed back with it. */
  webhook: (vars: Record<string, string>) => { url: string; metadata: Record<string, string> };
  timeoutMs: number;
  fetch?: typeof fetch;
}

const responseSchema = z.object({ attempt_id: z.string().min(1) });

export class SarvamCallPlacer implements CallPlacer {
  constructor(private readonly o: SarvamCallPlacerOptions) {}

  async placeCall(to: IndianMobile, purpose: CallPurpose, vars: Record<string, string>): Promise<{ attemptId: string }> {
    const { ids } = this.o;
    const url = `${this.o.baseUrl}/api/outbounds/v1/orgs/${encodeURIComponent(ids.orgId)}/workspaces/${encodeURIComponent(ids.workspaceId)}/outbounds`;
    let response: Response;
    try {
      response = await (this.o.fetch ?? fetch)(url, {
        method: "POST",
        headers: { "X-API-Key": this.o.apiKey, "content-type": "application/json" },
        body: JSON.stringify({
          app_config: {
            app_id: ids.appId,
            app_version: ids.appVersion,
            connection_config: { connection_id: ids.connectionId, agent_phone_number: ids.agentPhoneNumber },
            agent_variables: { ...vars, purpose },
            app_type: "agent",
            app_overrides: { initial_language_name: "Hindi" },
          },
          user_config: { user_phone_number: to },
          webhook_config: this.o.webhook({ ...vars, purpose }),
        }),
        signal: AbortSignal.timeout(this.o.timeoutMs),
      });
    } catch (error) {
      throw new CallNotPlacedError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network");
    }
    if (!response.ok) throw new CallNotPlacedError(`HTTP ${response.status}`);
    const parsed = responseSchema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) throw new CallNotPlacedError("unexpected response");
    return { attemptId: parsed.data.attempt_id };
  }
}

/** When the agent's ids or key are not set yet: every call is refused, and the website says so. */
export const unconfiguredCallPlacer: CallPlacer = {
  placeCall: async () => {
    throw new CallNotPlacedError("phone agent not configured");
  },
};
