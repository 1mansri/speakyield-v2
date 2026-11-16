import { z } from "zod";

/** POST /api/v1/early-access (D44). Lengths are capped here; the use case checks meaning. */
export const earlyAccessBody = z.object({
  requestId: z.string().regex(/^[A-Za-z0-9-]{8,64}$/),
  name: z.string().max(200),
  contact: z.string().max(200),
  role: z.string().max(20),
  interests: z.array(z.string().max(20)).max(8),
  message: z.string().max(2000).optional(),
  language: z.enum(["hi", "en"]),
  /** How long the form was open before it was sent, in milliseconds. */
  fillMs: z.number().int().min(0).max(86_400_000),
  /** A field people never see; a script that fills it is answered as received and dropped. */
  website: z.string().max(200).optional(),
});
