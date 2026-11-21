import type { MyProfile, SaveResult } from "@/core/usecases/staffProfiles";
import { apiError, json } from "./http";

/** Maps the staff use cases' results to HTTP (docs/04 Part B). Thin: no rules here. */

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
    case "signed_out":
      return apiError("SIGN_IN_REQUIRED");
  }
}
