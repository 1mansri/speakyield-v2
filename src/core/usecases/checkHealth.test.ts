import { describe, expect, it } from "vitest";
import type { HealthProbe } from "../ports/healthProbe";
import { checkHealth } from "./checkHealth";

describe("checkHealth", () => {
  it.each<[string, HealthProbe | null, Awaited<ReturnType<typeof checkHealth>>]>([
    ["reports the newest price date when the database answers", { newestPriceDate: async () => "2026-11-15" }, { db: "ok", newestPriceDate: "2026-11-15" }],
    ["reports ok with no date when there are no prices yet", { newestPriceDate: async () => null }, { db: "ok", newestPriceDate: null }],
    ["reports unreachable when the database fails, without throwing", { newestPriceDate: () => Promise.reject(new Error("timeout")) }, { db: "unreachable", newestPriceDate: null }],
    ["reports unreachable when no database is configured", null, { db: "unreachable", newestPriceDate: null }],
  ])("%s", async (_name, probe, expected) => {
    expect(await checkHealth(probe)).toEqual(expected);
  });
});
