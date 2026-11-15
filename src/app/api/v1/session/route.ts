import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { apiError, json, readJson } from "../_lib/http";
import { startSessionBody } from "../_schemas/session";

/**
 * Whether the browser reached us over HTTPS. Behind Vercel's or Dokploy's proxy the app itself
 * sees plain HTTP, so the proxy's x-forwarded-proto decides. A Secure cookie on a plain-HTTP
 * origin (the Docker image opened from a phone on the local network) would be dropped, and every
 * tap would then answer SESSION_REQUIRED.
 */
function reachedOverHttps(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return (forwarded ?? new URL(request.url).protocol.replace(":", "")) === "https";
}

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
      secure: reachedOverHttps(request),
      path: "/",
      maxAge: config.session.maxAgeSeconds,
    });
    return response;
  } catch (error) {
    container.logger.error("session start failed", { error: error instanceof Error ? error.name : "unknown" });
    return apiError("SERVICE_UNAVAILABLE");
  }
}
