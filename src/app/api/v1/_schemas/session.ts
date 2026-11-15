import { z } from "zod";

/** Slugs are lowercase ASCII with hyphens (docs/12 §1). */
export const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(40);

export const startSessionBody = z.object({
  villageSlug: slug.optional(),
  firstVisit: z.boolean(),
});
