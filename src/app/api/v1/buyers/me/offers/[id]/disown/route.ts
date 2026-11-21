import { z } from "zod";
import { container } from "@/composition/container";
import { apiError, json } from "../../../../../_lib/http";
import { gateResponse, guarded } from "../../../../../_lib/staffResponses";

/**
 * POST /api/v1/buyers/me/offers/[id]/disown: the buyer's "not me" for an offer set by call
 * (docs/06 Part B). Withdraws it at once and lists it for an admin. Safe to repeat.
 */
export async function POST(_request: Request, ctx: RouteContext<"/api/v1/buyers/me/offers/[id]/disown">) {
  return guarded(async () => {
    const id = z.uuid().safeParse((await ctx.params).id);
    if (!id.success) return apiError("NOT_FOUND");
    const result = await container.staff.disownOffer(id.data);
    if (result.kind === "disowned") return json({ status: "disowned" });
    if (result.kind === "not_found") return apiError("NOT_FOUND");
    return gateResponse(result.kind);
  });
}
