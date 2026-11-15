import type { NextRequest } from "next/server";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { apiError, json, readJson } from "../../_lib/http";
import { tapTurnBody } from "../../_schemas/tapTurn";

/** POST /api/v1/tap/turn: parse → handleTapTurn → TurnResponse. */
export async function POST(request: NextRequest) {
  const sessionId = request.cookies.get(config.session.cookieName)?.value;
  if (!sessionId) return apiError("SESSION_REQUIRED");

  const body = tapTurnBody.safeParse(await readJson(request));
  if (!body.success) return apiError("BAD_REQUEST");

  try {
    const result = await container.tapTurn({ sessionId, ...body.data });
    if (result.status === "no_session") return apiError("SESSION_REQUIRED");
    if (result.status === "unknown_crop") return apiError("BAD_REQUEST");
    return json(result.response);
  } catch (error) {
    container.logger.error("tap turn failed", { error: error instanceof Error ? error.name : "unknown" });
    return apiError("SERVICE_UNAVAILABLE");
  }
}
