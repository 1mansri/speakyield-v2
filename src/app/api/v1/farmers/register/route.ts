import { createHash } from "node:crypto";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { boundedJson } from "../../_lib/boundedJson";
import { apiError, json } from "../../_lib/http";
import { reachedOverHttps } from "../../_lib/https";
import { farmerRegisterBody } from "../../_schemas/farmer";

/**
 * POST /api/v1/farmers/register (D48 c): the number, village, crops and the tick. Places the agent's
 * confirmation call and answers 202 with the id to poll; the browser also gets that id in an
 * httpOnly cookie, so only this browser can collect the farmer cookie once the farmer says yes.
 */
export async function POST(request: Request) {
  const body = farmerRegisterBody.safeParse(await boundedJson(request, 2_048));
  if (!body.success) return apiError("BAD_REQUEST");
  try {
    // The sender's address only as a hash, for the per-sender cap; never stored as it is.
    const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
    const result = await container.farmerWeb.start(body.data, { key: createHash("sha256").update(`farmer-register:${address}`).digest("base64url").slice(0, 22) });
    switch (result.kind) {
      case "invalid":
        return json({ error: { code: "INVALID", messageHi: "कुछ जानकारी ठीक नहीं है.", fields: result.fields } }, { status: 422 });
      case "number_is_staff":
        return apiError("OTHER_ROLE");
      case "too_many":
        return apiError("TOO_MANY");
      case "call_failed":
        return apiError("CALL_FAILED");
      case "calling": {
        const response = json({ id: result.id, status: "calling", expiresAt: result.expiresAt }, { status: 202 });
        response.cookies.set(config.farmer.registrationCookieName, result.id, {
          httpOnly: true,
          sameSite: "lax",
          secure: reachedOverHttps(request),
          path: "/api/v1/farmers/register",
          maxAge: Math.ceil(config.agent.phoneConfirmTtlMs / 1000) + 60,
        });
        return response;
      }
    }
  } catch (error) {
    container.logger.error("farmer registration failed", { error: error instanceof Error ? error.name : "unknown" });
    return apiError("SERVICE_UNAVAILABLE");
  }
}
