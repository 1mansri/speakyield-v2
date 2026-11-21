import { z } from "zod";
import { container } from "@/composition/container";
import { apiError, json } from "../../../../_lib/http";
import { guarded } from "../../../../_lib/staffResponses";
import { decisionParam, staffKindParam } from "../../../../_schemas/staff";

/**
 * POST /api/v1/admin/buyers/[id]/approve, …/block, and the same for partners (admin only).
 * Repeating it is safe: the status is set, not toggled.
 */
export async function POST(_request: Request, ctx: RouteContext<"/api/v1/admin/[staff]/[id]/[decision]">) {
  return guarded(() => decide(ctx));
}

async function decide(ctx: RouteContext<"/api/v1/admin/[staff]/[id]/[decision]">) {
  const params = await ctx.params;
  const kind = staffKindParam.safeParse(params.staff);
  const decision = decisionParam.safeParse(params.decision);
  const id = z.uuid().safeParse(params.id);
  if (!kind.success || !decision.success || !id.success) return apiError("NOT_FOUND");
  const result = await container.staff.decide({
    kind: kind.data === "buyers" ? "buyer" : "partner",
    id: id.data,
    status: decision.data === "approve" ? "approved" : "blocked",
  });
  switch (result.kind) {
    case "done":
      return json({ status: result.status });
    case "not_found":
      return apiError("NOT_FOUND");
    case "signed_out":
      return apiError("SIGN_IN_REQUIRED");
    case "forbidden":
      return apiError("FORBIDDEN");
  }
}
