import { z } from "zod";
import { container } from "@/composition/container";
import { apiError, json } from "../../_lib/http";
import { guarded } from "../../_lib/staffResponses";

/**
 * GET /api/v1/admin/calls?before= (admin only): phone-agent calls, newest first, each with its tool
 * replies and the transcript number check (D49 c), and the buyers' "not me" reports.
 */
export async function GET(request: Request) {
  return guarded(async () => {
    const before = z.iso.datetime().nullable().safeParse(new URL(request.url).searchParams.get("before"));
    if (!before.success) return apiError("BAD_REQUEST");
    const result = await container.agent.listCalls(before.data);
    if (result.kind === "signed_out") return apiError("SIGN_IN_REQUIRED");
    if (result.kind === "forbidden") return apiError("FORBIDDEN");
    return json({ calls: result.calls, disowned: result.disowned });
  });
}
