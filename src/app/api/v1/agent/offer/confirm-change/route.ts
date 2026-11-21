import { z } from "zod";
import { container } from "@/composition/container";
import { agentTool, words } from "../../_lib/tool";

/** POST /api/v1/agent/offer/confirm-change (`confirm_offer_change`): the token and the buyer's answer. */
export const POST = agentTool("confirm_offer_change", z.object({ token: z.string().min(1).max(100), answer_words: words }), (call, b) =>
  container.agent.confirmOfferChange(call, { token: b.token, answer: b.answer_words }),
);
