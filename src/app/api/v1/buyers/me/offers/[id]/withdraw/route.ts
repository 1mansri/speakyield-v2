import { z } from "zod";
import { container } from "@/composition/container";
import { apiError, json } from "../../../../../_lib/http";
import { gateResponse, guarded } from "../../../../../_lib/staffResponses";

/** POST /api/v1/buyers/me/offers/[id]/withdraw: takes one of the buyer's own live offers down. Safe to repeat. */
export async function POST(_request: Request, ctx: RouteContext<"/api/v1/buyers/me/offers/[id]/withdraw">) {
  return guarded(async () => {
    const id = z.uuid().safeParse((await ctx.params).id);
    if (!id.success) return apiError("NOT_FOUND");
    const result = await container.staff.withdrawOffer(id.data);
    if (result.kind === "withdrawn") return json({ status: "withdrawn" });
    if (result.kind === "not_found") return apiError("NOT_FOUND");
    return gateResponse(result.kind);
  });
}
