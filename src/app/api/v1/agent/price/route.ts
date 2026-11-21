import { z } from "zod";
import { container } from "@/composition/container";
import { agentTool, optionalWords, words } from "../_lib/tool";

/** POST /api/v1/agent/price (`get_price`): best live offer and freshest mandi price, each with its source. */
export const POST = agentTool("get_price", z.object({ crop_words: words, village_words: optionalWords }), (call, b) =>
  container.agent.price(call, { crop: b.crop_words, village: b.village_words }),
);
