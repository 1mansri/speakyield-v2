import { z } from "zod";
import { container } from "@/composition/container";
import { agentTool, optionalWords, words } from "../../_lib/tool";

/** POST /api/v1/agent/farmer/register (`register_farmer`): village, crops, optional name, spoken consent. */
export const POST = agentTool(
  "register_farmer",
  z.object({ village_words: words, crop_words: words, name_words: optionalWords, consent_words: optionalWords }),
  (call, b) => container.agent.registerFarmer(call, { village: b.village_words, crops: b.crop_words, name: b.name_words, consent: b.consent_words }),
);
