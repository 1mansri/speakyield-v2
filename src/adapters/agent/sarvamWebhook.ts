import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { parseIndianMobile } from "@/core/domain/phone";
import type { CallReport } from "@/core/usecases/agentCalls";

/**
 * Sarvam's post-call webhooks (docs.sarvam.ai/voice-agents, read 21 Nov 2026).
 *
 * Inbound deployments with a stored webhook config are signed: header `Sarvam-Signature:
 * sha256=<hex>` over "<Sarvam-Timestamp>.<raw body>" with HMAC-SHA256, keyed by the whole signing
 * secret (with its `whsec_` prefix); timestamps older than five minutes are refused (/settings/webhooks).
 * Payload (/api/deployments/webhooks/webhook-payload): `interaction_id`, `user_phone_number` (E.164),
 * `start_datetime`, `duration` (seconds), `interaction_transcript: [{ role, en_text, indic_text? }]`.
 *
 * Instant outbound webhooks are not signed (/api/instant-outbound/webhook-payload): `attempt_id`,
 * `status` (connected | no_answer | busy | failed), `interaction_id`, `duration`,
 * `interaction_transcript: [{ role, en_text }]`, and our own `webhook_config.metadata` echoed back.
 * We put an HMAC of the confirmation id in that metadata and check it (`outboundKey`).
 */

export const SIGNATURE_TOLERANCE_S = 300;

const hex = (key: string, text: string | Buffer) => createHmac("sha256", key).update(text).digest("hex");

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function verifySarvamSignature(input: { rawBody: Buffer; signature: string | null; timestamp: string | null; secret: string; nowMs: number }): boolean {
  const { signature, timestamp } = input;
  if (!signature || !timestamp || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(input.nowMs / 1000 - Number(timestamp)) > SIGNATURE_TOLERANCE_S) return false;
  const expected = `sha256=${hex(input.secret, Buffer.concat([Buffer.from(`${timestamp}.`), input.rawBody]))}`;
  return sameText(signature, expected);
}

/** The key we put in an outbound call's webhook metadata, so its unsigned result can be trusted. */
export function outboundKey(secret: string, confirmationId: string): string {
  return hex(secret, `outbound:${confirmationId}`);
}

export function outboundKeyMatches(secret: string, confirmationId: string, key: string): boolean {
  return sameText(key, outboundKey(secret, confirmationId));
}

const DEVANAGARI = /[ऀ-ॿ]/;

const turn = z.object({ role: z.string(), en_text: z.string().nullish(), indic_text: z.string().nullish() });

function transcriptOf(turns: z.infer<typeof turn>[] | null | undefined): CallReport["transcript"] {
  return (turns ?? []).flatMap((t) => {
    const role = t.role === "agent" || t.role === "assistant" ? "agent" : t.role === "user" ? "user" : null;
    const hindi = t.indic_text && DEVANAGARI.test(t.indic_text) ? t.indic_text : t.en_text && DEVANAGARI.test(t.en_text) ? t.en_text : null;
    const text = hindi ?? t.en_text ?? t.indic_text ?? "";
    return role ? [{ role, text, hindi: hindi !== null }] : [];
  });
}

const inboundSchema = z.object({
  interaction_id: z.string().min(1).max(200),
  user_phone_number: z.string().nullish(),
  start_datetime: z.string().nullish(),
  duration: z.number().nullish(),
  interaction_transcript: z.array(turn).nullish(),
});

export function parseInboundReport(body: unknown, nowIso: string): CallReport | null {
  const p = inboundSchema.safeParse(body);
  if (!p.success) return null;
  const started = p.data.start_datetime && !Number.isNaN(Date.parse(p.data.start_datetime)) ? new Date(p.data.start_datetime).toISOString() : nowIso;
  return {
    interactionId: p.data.interaction_id,
    direction: "inbound",
    caller: p.data.user_phone_number ? parseIndianMobile(p.data.user_phone_number) : null,
    startedAt: started,
    durationS: Math.max(0, Math.round(p.data.duration ?? 0)),
    transcript: transcriptOf(p.data.interaction_transcript),
    outbound: null,
  };
}

const outboundSchema = z.object({
  attempt_id: z.string().min(1).max(200),
  status: z.string(),
  interaction_id: z.string().max(200).nullish(),
  duration: z.number().nullish(),
  interaction_transcript: z.array(turn).nullish(),
  webhook_config: z.object({ metadata: z.record(z.string(), z.unknown()).nullish() }).nullish(),
});

export function parseOutboundReport(body: unknown, nowIso: string): { report: CallReport; confirmationId: string | null; key: string | null } | null {
  const p = outboundSchema.safeParse(body);
  if (!p.success) return null;
  const meta = p.data.webhook_config?.metadata ?? {};
  const durationS = Math.max(0, Math.round(p.data.duration ?? 0));
  return {
    report: {
      // An unanswered call has no interaction; the attempt id keeps the row unique.
      interactionId: p.data.interaction_id || `attempt:${p.data.attempt_id}`,
      direction: "outbound",
      caller: null,
      startedAt: new Date(Date.parse(nowIso) - durationS * 1000).toISOString(),
      durationS,
      transcript: transcriptOf(p.data.interaction_transcript),
      outbound: { attemptId: p.data.attempt_id, connected: p.data.status === "connected", confirmationId: typeof meta.confirmation_id === "string" ? meta.confirmation_id : null },
    },
    confirmationId: typeof meta.confirmation_id === "string" ? meta.confirmation_id : null,
    key: typeof meta.key === "string" ? meta.key : null,
  };
}
