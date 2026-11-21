import { z } from "zod";
import { container } from "@/composition/container";
import { agentTool } from "../_lib/tool";

/** POST /api/v1/agent/availability (`set_availability`): whether the agent calls this buyer about sales. */
export const POST = agentTool("set_availability", z.object({ state: z.enum(["on", "off"]) }), (call, b) => container.agent.setAvailability(call, { state: b.state }));
