import { z } from "zod";

/** POST /api/v1/farmers/register: the number as typed on the keypad, the village and crops tapped, the tick. */
export const farmerRegisterBody = z.object({
  phone: z.string().max(20),
  villageId: z.number().int().positive(),
  cropIds: z.array(z.number().int().positive()).max(20),
  agreed: z.boolean(),
});
