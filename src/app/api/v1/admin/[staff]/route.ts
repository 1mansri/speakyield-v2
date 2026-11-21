import { container } from "@/composition/container";
import { apiError, json } from "../../_lib/http";
import { guarded } from "../../_lib/staffResponses";
import { staffKindParam, staffStatusQuery } from "../../_schemas/staff";

/**
 * GET /api/v1/admin/buyers?status=pending and /api/v1/admin/partners?status=pending (admin only):
 * profiles with that status, oldest first. The admin sees phone numbers, to check them.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/v1/admin/[staff]">) {
  return guarded(async () => {
    const kind = staffKindParam.safeParse((await ctx.params).staff);
    if (!kind.success) return apiError("NOT_FOUND");
    const status = staffStatusQuery.parse(new URL(request.url).searchParams.get("status") ?? "pending");
    const result = await container.staff.listByStatus(status, [kind.data === "buyers" ? "buyer" : "partner"]);
    if (result.kind === "signed_out") return apiError("SIGN_IN_REQUIRED");
    if (result.kind === "forbidden") return apiError("FORBIDDEN");
    return json(kind.data === "buyers" ? { buyers: result.queue.buyers } : { partners: result.queue.partners });
  });
}
