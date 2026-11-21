import { verifySarvamSignature, parseInboundReport } from "@/adapters/agent/sarvamWebhook";
import { container } from "@/composition/container";
import { readBoundedBody } from "../../../_lib/boundedBody";
import { json } from "../../../_lib/http";

/**
 * POST /api/v1/agent/webhooks/sarvam: Sarvam's signed post-call webhook for inbound calls (D49 c).
 * The signature is checked on the raw bytes before anything is parsed; a repeated event is saved
 * once (unique interaction id). Answers 200 quickly so Sarvam does not retry.
 */
export async function POST(request: Request) {
  const secret = container.agent.webhookSecret();
  if (!secret) return json({ error: { code: "SERVICE_UNAVAILABLE" } }, { status: 503 });
  const read = await readBoundedBody(request.body, 2_000_000);
  if (!read.ok) return json({ error: { code: "BAD_REQUEST" } }, { status: 400 });
  const rawBody = Buffer.from(read.bytes);
  const signed = verifySarvamSignature({
    rawBody,
    signature: request.headers.get("sarvam-signature"),
    timestamp: request.headers.get("sarvam-timestamp"),
    secret,
    nowMs: container.clock.now().getTime(),
  });
  if (!signed) return json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

  let body: unknown;
  try {
    body = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return json({ error: { code: "BAD_REQUEST" } }, { status: 400 });
  }
  const report = parseInboundReport(body, container.clock.now().toISOString());
  if (!report) return json({ error: { code: "BAD_REQUEST" } }, { status: 400 });
  const result = await container.agent.recordReport(report);
  return json({ ok: true, saved: result.kind === "saved", numberCheck: result.numberCheck });
}
