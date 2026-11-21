import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { AgentCallRepo, AgentReply, CallRecord, CallWithTools, ToolCallLog } from "@/core/ports/agentCallRepo";
import { rowsOf } from "./rows";
import { agentCalls, agentToolCalls } from "./schema";
import type { Db } from "./types";

const time = z.union([z.string(), z.date()]);
const iso = (v: string | Date) => new Date(v).toISOString();
const listRow = z.object({
  id: z.string(),
  interaction_id: z.string(),
  direction: z.enum(["inbound", "outbound"]),
  role: z.enum(["farmer", "buyer", "partner", "unknown"]),
  actor_id: z.string().nullable(),
  started_at: time,
  duration_s: z.number(),
  transcript: z.array(z.object({ role: z.enum(["agent", "user"]), text: z.string() })).nullable(),
  number_check: z.enum(["ok", "mismatch", "not_checked"]),
  mismatches: z.array(z.object({ value: z.number(), line: z.string() })),
  tools: z.array(z.object({ tool: z.string(), request: z.record(z.string(), z.unknown()), reply: z.object({ ok: z.boolean(), say: z.string(), data: z.record(z.string(), z.unknown()) }), ms: z.number(), created_at: time })),
});

/** Phone-agent calls and tool replies (D49 c); one statement per method. */
export class DrizzleAgentCallRepo implements AgentCallRepo {
  constructor(private readonly db: Db) {}

  async logTool(e: ToolCallLog): Promise<void> {
    await this.db
      .insert(agentToolCalls)
      .values({ id: e.id, interactionId: e.interactionId, tool: e.tool, request: e.request, reply: e.reply, ms: e.ms, createdAt: new Date(e.createdAt) })
      .onConflictDoNothing();
  }

  async saysFor(interactionId: string): Promise<string[]> {
    const rows = await this.db
      .select({ reply: agentToolCalls.reply })
      .from(agentToolCalls)
      .where(eq(agentToolCalls.interactionId, interactionId))
      .orderBy(asc(agentToolCalls.createdAt));
    return rows.map((r) => r.reply.say);
  }

  async saveCall(c: CallRecord): Promise<boolean> {
    const rows = await this.db
      .insert(agentCalls)
      .values({
        id: c.id,
        interactionId: c.interactionId,
        direction: c.direction,
        role: c.role,
        actorId: c.actorId,
        startedAt: new Date(c.startedAt),
        durationS: c.durationS,
        transcript: c.transcript,
        numberCheck: c.numberCheck,
        mismatches: c.mismatches,
      })
      .onConflictDoNothing({ target: agentCalls.interactionId })
      .returning({ id: agentCalls.id });
    return rows.length > 0;
  }

  async list(limit: number, before: string | null): Promise<CallWithTools[]> {
    // One statement: the calls, each with its tool calls gathered as JSON.
    const result = await this.db.execute(sql`
      select c.id, c.interaction_id, c.direction, c.role, c.actor_id, c.started_at, c.duration_s, c.transcript, c.number_check, c.mismatches,
             (select coalesce(json_agg(json_build_object('tool', t.tool, 'request', t.request, 'reply', t.reply, 'ms', t.ms, 'created_at', t.created_at)
                                       order by t.created_at), '[]'::json)
                from agent_tool_calls t where t.interaction_id = c.interaction_id) as tools
        from agent_calls c
       where ${before}::timestamptz is null or c.started_at < ${before}::timestamptz
       order by c.started_at desc
       limit ${limit}
    `);
    return rowsOf(result).map((raw) => {
      const r = listRow.parse(raw);
      return {
        id: r.id,
        interactionId: r.interaction_id,
        direction: r.direction,
        role: r.role,
        actorId: r.actor_id,
        startedAt: iso(r.started_at),
        durationS: r.duration_s,
        transcript: r.transcript ?? [],
        numberCheck: r.number_check,
        mismatches: r.mismatches,
        tools: r.tools.map((t) => ({ tool: t.tool, request: t.request, reply: t.reply as AgentReply, ms: t.ms, createdAt: iso(t.created_at) })),
      };
    });
  }

  async purge(before: string): Promise<number> {
    // One statement: the old calls go, and with them every tool call as old.
    const result = await this.db.execute(sql`
      with gone_tools as (delete from agent_tool_calls where created_at < ${before}::timestamptz)
      delete from agent_calls where started_at < ${before}::timestamptz returning id
    `);
    return rowsOf(result).length;
  }
}
