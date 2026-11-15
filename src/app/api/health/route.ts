import { container } from "@/composition/container";
import { json } from "../v1/_lib/http";

/** GET /api/health: database reachability and the newest price date (not versioned). */
export async function GET() {
  const health = await container.health();
  return json(health, { status: health.db === "ok" ? 200 : 503 });
}
