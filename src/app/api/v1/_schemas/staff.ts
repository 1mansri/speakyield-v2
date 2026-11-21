import { z } from "zod";

/** Request bodies for the staff side (docs/04 Part B, B1). Shape only; core checks the meaning. */

const id = z.number().int().positive();

export const buyerProfileBody = z.object({
  businessName: z.string().max(200),
  town: z.string().max(200),
  phone: z.string().max(40),
  cropIds: z.array(id).max(50),
  gstin: z.string().max(40).nullable().optional(),
  receivingMarketId: id,
  agreed: z.boolean(),
});

export const partnerProfileBody = z.object({
  name: z.string().max(200),
  phone: z.string().max(40),
  vehicle: z.string().max(40),
  capacityKg: z.number(),
  serviceVillageIds: z.array(id).max(50),
  agreed: z.boolean(),
});

export const staffStatusQuery = z.enum(["pending", "approved", "blocked"]).catch("pending");
export const staffKindParam = z.enum(["buyers", "partners"]);
export const decisionParam = z.enum(["approve", "block"]);
