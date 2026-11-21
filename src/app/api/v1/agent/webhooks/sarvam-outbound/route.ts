import { outboundKeyMatches, parseOutboundReport } from "@/adapters/agent/sarvamWebhook";
import { container } from "@/composition/container";
import { boundedJson } from "../../../_lib/boundedJson";
import { json } from "../../../_lib/http";

/**
 * POST /api/v1/agent/webhooks/sarvam-outbound: the result of an outbound call we placed. Sarvam
 * does not sign these (docs, 21 Nov 2026), so the metadata we sent with the call carries an HMAC of
 * the confirmation id, keyed by our tool token; anything without a matching key is refused.
 */
export async function POST(request: Request) {
  const secret = container.agent.toolToken();
  if (!secret) return json({ error: { code: "SERVICE_UNAVAILABLE" } }, { status: 503 });
  const parsed = parseOutboundReport(await boundedJson(request, 2_000_000), container.clock.now().toISOString());
  if (!parsed) return json({ error: { code: "BAD_REQUEST" } }, { status: 400 });
  if (!parsed.confirmationId || !parsed.key || !outboundKeyMatches(secret, parsed.confirmationId, parsed.key)) {
    return json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });
  }
  const result = await container.agent.recordReport(parsed.report);
  return json({ ok: true, saved: result.kind === "saved" });
}
