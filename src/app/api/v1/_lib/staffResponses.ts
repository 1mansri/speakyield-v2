import type { MyProfile, SaveResult } from "@/core/usecases/staffProfiles";
import { container } from "@/composition/container";
import { apiError, json } from "./http";

/** Maps the staff use cases' results to HTTP (docs/04 Part B). Thin: no rules here. */

/**
 * Runs a staff handler; anything it throws (the database or the phone key unavailable, an unreadable
 * stored number) becomes 503 SERVICE_UNAVAILABLE instead of an unshaped 500. Logged by name only.
 */
export async function guarded(handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    container.logger.error("staff request failed", { error: error instanceof Error ? error.name : "unknown" });
    return apiError("SERVICE_UNAVAILABLE");
  }
}

export function profileResponse(result: MyProfile) {
  if (result.kind === "signed_out") return apiError("SIGN_IN_REQUIRED");
  if (result.kind === "none") return json({ role: null, isAdmin: result.isAdmin, profile: null });
  return json({ role: result.kind, isAdmin: result.isAdmin, profile: result.profile });
}

export function saveResponse<P, F>(result: SaveResult<P, F>) {
  switch (result.kind) {
    case "saved":
      return json({ profile: result.profile });
    case "invalid":
      return json({ error: { code: "INVALID", messageHi: "कुछ जानकारी ठीक नहीं है.", fields: result.fields } }, { status: 422 });
    case "phone_taken":
      return apiError("PHONE_TAKEN");
    case "other_role":
      return apiError("OTHER_ROLE");
    case "blocked":
      return apiError("FORBIDDEN");
    case "signed_out":
      return apiError("SIGN_IN_REQUIRED");
  }
}

/** The offer use cases' shared refusals: signed out, not a buyer, or not approved yet. */
export function gateResponse(kind: "signed_out" | "not_buyer" | "not_approved") {
  return kind === "signed_out" ? apiError("SIGN_IN_REQUIRED") : apiError("FORBIDDEN");
}
