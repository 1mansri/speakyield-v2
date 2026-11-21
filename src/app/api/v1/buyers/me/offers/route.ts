import { container } from "@/composition/container";
import { boundedJson } from "../../../_lib/boundedJson";
import { apiError, json } from "../../../_lib/http";
import { gateResponse, guarded } from "../../../_lib/staffResponses";
import { offerBody } from "../../../_schemas/staff";

const MAX_BYTES = 8 * 1024;

/** GET /api/v1/buyers/me/offers: the approved buyer's live offers and whether they take calls. */
export async function GET() {
  return guarded(async () => {
    const result = await container.staff.myOffers();
    if (result.kind !== "listed") return gateResponse(result.kind);
    return json({ available: result.available, offers: result.offers });
  });
}

/** POST /api/v1/buyers/me/offers: set or change the offer for one crop (the old one is replaced). */
export async function POST(request: Request) {
  return guarded(async () => {
    const body = offerBody.safeParse(await boundedJson(request, MAX_BYTES));
    if (!body.success) return apiError("BAD_REQUEST");
    const result = await container.staff.saveOffer(body.data);
    if (result.kind === "saved") return json({ offer: result.offer });
    if (result.kind === "invalid") return json({ error: { code: "INVALID", messageHi: "कुछ जानकारी ठीक नहीं है.", fields: result.fields } }, { status: 422 });
    return gateResponse(result.kind);
  });
}
