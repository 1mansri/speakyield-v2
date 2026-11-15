import { z } from "zod";
import { slug } from "./session";

/** Made on the phone for each turn; a repeat returns the stored response. */
export const clientTurnId = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/);

/**
 * v1 tap turn. Only `ask_price` exists in Phase 0; later actions are added as new enum
 * members, which is an additive change (docs/12 §4.1).
 */
export const tapTurnBody = z.discriminatedUnion("action", [
  z.object({ clientTurnId, action: z.literal("ask_price"), payload: z.object({ crop: slug }) }),
]);
