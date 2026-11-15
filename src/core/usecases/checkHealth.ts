import type { IsoDate } from "../domain/dates";
import type { HealthProbe } from "../ports/healthProbe";

export type Health = { db: "ok" | "unreachable"; newestPriceDate: IsoDate | null };

/** `/api/health`: database reachability and the age of the newest price (docs/02). */
export async function checkHealth(probe: HealthProbe | null): Promise<Health> {
  if (!probe) return { db: "unreachable", newestPriceDate: null };
  try {
    return { db: "ok", newestPriceDate: await probe.newestPriceDate() };
  } catch {
    return { db: "unreachable", newestPriceDate: null };
  }
}
