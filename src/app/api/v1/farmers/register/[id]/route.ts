import type { NextRequest } from "next/server";
import { z } from "zod";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { apiError, json } from "../../../_lib/http";
import { reachedOverHttps } from "../../../_lib/https";

/**
 * GET /api/v1/farmers/register/[id] (polled): calling, confirmed, failed or expired. On confirmed
 * the farmer's httpOnly cookie is set (D48 c). Only the browser holding the registration cookie
 * for this id may ask; any other gets 404.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/v1/farmers/register/[id]">) {
  const id = z.uuid().safeParse((await ctx.params).id);
  const held = request.cookies.get(config.farmer.registrationCookieName)?.value;
  if (!id.success || held !== id.data) return apiError("NOT_FOUND");
  try {
    const result = await container.farmerWeb.status(id.data);
    if (result.kind === "not_found") return apiError("NOT_FOUND");
    if (result.kind !== "confirmed") return json({ status: result.kind, expiresAt: result.expiresAt });
    const response = json({ status: "confirmed" });
    const secure = reachedOverHttps(request);
    response.cookies.set(config.farmer.cookieName, result.cookie, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: result.maxAgeS });
    response.cookies.set(config.farmer.registrationCookieName, "", { httpOnly: true, sameSite: "lax", secure, path: "/api/v1/farmers/register", maxAge: 0 });
    return response;
  } catch (error) {
    container.logger.error("farmer registration status failed", { error: error instanceof Error ? error.name : "unknown" });
    return apiError("SERVICE_UNAVAILABLE");
  }
}
