import { z } from "zod";
import { container } from "@/composition/container";
import { agentTool, words } from "../../_lib/tool";

/** POST /api/v1/agent/phone/confirm (`confirm_phone`, on the agent's call to a website farmer): the farmer's yes or no. */
export const POST = agentTool("confirm_phone", z.object({ confirmation_id: z.uuid(), answer_words: words }), (call, b) =>
  container.agent.confirmPhone(call, { confirmationId: b.confirmation_id, answer: b.answer_words }),
);
