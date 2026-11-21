import { container } from "@/composition/container";
import { boundedJson } from "../../_lib/boundedJson";
import { apiError } from "../../_lib/http";
import { guarded, profileResponse, saveResponse } from "../../_lib/staffResponses";
import { buyerProfileBody } from "../../_schemas/staff";

const MAX_BYTES = 8 * 1024;

/** GET /api/v1/buyers/me: the signed-in person's role and profile (null when they have none yet). */
export async function GET() {
  return guarded(async () => profileResponse(await container.staff.myProfile()));
}

/** PUT /api/v1/buyers/me: create or update the signed-in buyer's profile (pending until approved). */
export async function PUT(request: Request) {
  return guarded(async () => {
    const body = buyerProfileBody.safeParse(await boundedJson(request, MAX_BYTES));
    if (!body.success) return apiError("BAD_REQUEST");
    return saveResponse(await container.staff.saveBuyer(body.data));
  });
}
