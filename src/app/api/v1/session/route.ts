import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { readEnv } from "@/composition/env";
import { apiError, json, readJson } from "../_lib/http";
import { startSessionBody } from "../_schemas/session";

/** POST /api/v1/session: parse → startSession → { sessionId } and an httpOnly cookie. */
export async function POST(request: Request) {
  const body = startSessionBody.safeParse(await readJson(request));
  if (!body.success) return apiError("BAD_REQUEST");

  try {
    const session = await container.startSession({
      channel: "web",
      isFirstVisit: body.data.firstVisit,
      villageSlug: body.data.villageSlug,
    });
    const response = json({ sessionId: session.id });
    response.cookies.set(config.session.cookieName, session.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: readEnv().NODE_ENV === "production",
      path: "/",
      maxAge: config.session.maxAgeSeconds,
    });
    return response;
  } catch (error) {
    container.logger.error("session start failed", { error: error instanceof Error ? error.name : "unknown" });
    return apiError("SERVICE_UNAVAILABLE");
  }
}
