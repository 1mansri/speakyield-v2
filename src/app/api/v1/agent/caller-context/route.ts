import { z } from "zod";
import { container } from "@/composition/container";
import { agentTool } from "../_lib/tool";

/** POST /api/v1/agent/caller-context (`caller_context`, on start): who is calling (D49 d). */
export const POST = agentTool("caller_context", z.object({}), (call) => container.agent.callerContext(call));
