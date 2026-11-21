import { z } from "zod";

/** Request bodies for the staff side (docs/04 Part B, B1). Shape only; core checks the meaning. */

const id = z.number().int().positive();

export const buyerProfileBody = z.object({
  businessName: z.string().max(200),
  town: z.string().max(200),
  phone: z.string().max(40),
  cropIds: z.array(id).max(50),
  gstin: z.string().max(40).nullable().optional(),
  // 0 means none chosen; core then names the field (422), instead of a bare 400.
  receivingMarketId: z.number().int().nonnegative(),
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

/** A buyer's offer (B2). Money arrives as integer paise per quintal; core checks the meaning. */
export const offerBody = z.object({
  cropId: z.number().int().nonnegative(),
  pricePaisePerQtl: z.number(),
  deductions: z
    .array(z.object({ labelHi: z.string().max(80), kind: z.enum(["paise_per_qtl", "bps"]), amount: z.number() }))
    .max(20),
  minKg: z.number(),
  maxKg: z.number(),
  pickupVillageIds: z.array(z.number().int().positive()).max(100),
  buyerCollects: z.boolean(),
  validFor: z.string().max(10),
});

export const availabilityBody = z.object({ available: z.boolean() });
