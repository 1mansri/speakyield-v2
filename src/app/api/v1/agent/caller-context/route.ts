import { z } from "zod";
import { container } from "@/composition/container";
import { agentTool, optionalWords } from "../_lib/tool";

/**
 * POST /api/v1/agent/caller-context (`caller_context`, on start): who is calling (D49 d). `purpose`
 * is the agent variable our outbound call sets ("confirm_phone"); on that call the greeting is the
 * confirmation question, because the greeting is spoken before the model's first turn.
 */
export const POST = agentTool("caller_context", z.object({ purpose: optionalWords }), (call, b) => container.agent.callerContext(call, { purpose: b.purpose }));
