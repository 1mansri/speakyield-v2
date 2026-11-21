import { container } from "@/composition/container";
import { boundedJson } from "../../../_lib/boundedJson";
import { apiError, json } from "../../../_lib/http";
import { gateResponse, guarded } from "../../../_lib/staffResponses";
import { availabilityBody } from "../../../_schemas/staff";

/** PUT /api/v1/buyers/me/availability: whether the agent may call this buyer about sales (D48 f). */
export async function PUT(request: Request) {
  return guarded(async () => {
    const body = availabilityBody.safeParse(await boundedJson(request, 1024));
    if (!body.success) return apiError("BAD_REQUEST");
    const result = await container.staff.setAvailability(body.data.available);
    if (result.kind === "set") return json({ available: result.available });
    return gateResponse(result.kind);
  });
}
