import { createHash, timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { z } from "zod";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { parseIndianMobile } from "@/core/domain/phone";
import type { AgentReply } from "@/core/ports/agentCallRepo";
import { agentSay } from "@/core/replies/agentReplies";
import type { AgentCall } from "@/core/usecases/agentCaller";
import { boundedJson } from "../../_lib/boundedJson";
import { json } from "../../_lib/http";

/**
 * One phone-agent tool (D49 f, docs/04 Part B): only Sarvam's bearer token (compared in constant
 * time; a browser cookie is never read here), a byte limit, Zod, a per-number and global rate limit,
 * a hard time limit, and a log row for the transcript number check. The reply is `{ ok, say, data }`
 * with status 200 even when `ok` is false, so the agent reads our failure sentence; a request we
 * cannot read gets 400 and Sarvam's own "If it fails" line.
 *
 * Every tool body carries `interaction_id` (Sarvam's "Interaction ID") and, on inbound calls,
 * `caller` ("User Identifier"), inserted with @ in the tool's body (agent/sarvam/tools.json).
 * Either may arrive empty or null: User Identifier is not set on outbound calls, and the builder's
 * Send button has no call at all (seen 22 Nov 2026). A missing interaction id gets a fresh one, so
 * nothing on that request can lean on an earlier reply (a yes is never taken as consent to a notice).
 */

const blankToNull = (v: unknown) => (v === undefined || (typeof v === "string" && v.trim() === "") ? null : v);

const envelope = z.object({
  interaction_id: z.preprocess(blankToNull, z.string().trim().max(200).nullable()),
  caller: z.preprocess(blankToNull, z.string().max(40).nullable()),
});

/** Words as the caller said them: never a number the model worked out (D49 b). */
export const words = z.string().max(500);
/** Left empty by the agent: absent, null or "". */
export const optionalWords = z.preprocess((v) => (v === null ? undefined : v), words.optional());

function bearerMatches(header: string | null, token: string): boolean {
  if (!header?.startsWith("Bearer ")) return false;
  const digest = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(digest(header.slice(7).trim()), digest(token));
}

function withinMs<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("tool time limit")), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/**
 * What arrived as `caller`, described without its value: the log must never hold a number, but the
 * first live calls showed Sarvam's "User identifier" may not be the caller's number (22 Nov 2026),
 * and its shape ("hex(64)", "+digits(12)") says what it is.
 */
export function callerShape(value: string | null): string {
  if (!value) return "none";
  const v = value.trim();
  const kind = /^\+\d+$/.test(v) ? "+digits" : /^\d+$/.test(v) ? "digits" : /^[0-9a-f]+$/i.test(v) ? "hex" : "other";
  // The digits before a trailing 10-digit mobile are a prefix (0, 91, 091…), not part of the number.
  const lead = /^\+?(\d{1,4})[6-9]\d{9}$/.exec(v)?.[1];
  return `${kind}(${v.length})${lead ? ` prefix ${lead}` : ""}`;
}

const failed = (reason: string): AgentReply => ({ ok: false, say: agentSay.failed(), data: { reason } });

export function agentTool<S extends z.ZodObject>(tool: string, schema: S, run: (call: AgentCall, input: z.infer<S>) => Promise<AgentReply>) {
  return async function POST(request: Request): Promise<Response> {
    const started = Date.now();
    const token = container.agent.toolToken();
    if (!token) return json({ error: { code: "SERVICE_UNAVAILABLE" } }, { status: 503 });
    if (!bearerMatches(request.headers.get("authorization"), token)) return json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });

    const raw = await boundedJson(request, config.agent.toolBodyMaxBytes);
    const head = envelope.safeParse(raw);
    const body = schema.safeParse(raw);
    if (!head.success || !body.success) {
      // Field names only, never values: a body can carry a phone number.
      const fields = [...(head.error?.issues ?? []), ...(body.error?.issues ?? [])].map((i) => i.path.join("."));
      container.logger.warn("agent tool request refused", { tool, fields: [...new Set(fields)].join(",") });
      return json({ error: { code: "BAD_REQUEST" } }, { status: 400 });
    }

    if (!head.data.interaction_id) container.logger.warn("agent tool called without an interaction id", { tool });
    const interactionId = head.data.interaction_id ?? `none:${container.ids.uuid()}`;
    const call: AgentCall = { interactionId, caller: parseIndianMobile(head.data.caller ?? "") };
    let reply: AgentReply;
    try {
      reply = (await container.agent.allow(call)) ? await withinMs(run(call, body.data), config.agent.toolTimeoutMs) : failed("rate_limited");
    } catch (error) {
      container.logger.error("agent tool failed", { tool, error: error instanceof Error ? error.message : "error" });
      reply = failed("error");
    }
    const ms = Date.now() - started;

    // The log row is written after the reply is sent: the caller never waits for it. No phone number in it.
    const { caller: _caller, ...rest } = (raw ?? {}) as Record<string, unknown>;
    const logged = { ...rest, caller_shape: callerShape(head.data.caller), caller_read: call.caller !== null };
    const from = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    after(async () => {
      if (ms > config.agent.toolBudgetMs) container.logger.warn("agent tool over budget", { tool, ms });
      if (from && !(config.agent.egressIps as readonly string[]).includes(from)) container.logger.warn("agent tool called from outside Sarvam's addresses", { tool });
      await container.agent
        .logTool({ id: container.ids.uuid(), interactionId: call.interactionId, tool, request: logged, reply, ms, createdAt: new Date(started).toISOString() })
        .catch((error: unknown) => container.logger.error("agent tool log failed", { tool, error: error instanceof Error ? error.name : "error" }));
    });
    return json(reply);
  };
}
