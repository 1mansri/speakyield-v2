import { z } from "zod";
import { container } from "@/composition/container";
import { agentTool, optionalWords, words } from "../../_lib/tool";

/** POST /api/v1/agent/offer/propose-change (`propose_offer_change`): the read-back and its token; saves nothing. */
export const POST = agentTool("propose_offer_change", z.object({ crop_words: words, change_words: words, validity_words: optionalWords }), (call, b) =>
  container.agent.proposeOfferChange(call, { crop: b.crop_words, change: b.change_words, validity: b.validity_words }),
);
