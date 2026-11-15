import { createDb } from "../src/adapters/db/client";
import { requireEnv } from "../src/composition/env";
import { CROPS, MARKETS, TRANSPORT_RATE, VILLAGES } from "./reference-data";
import { seedReference } from "./seedReference";

/**
 * `pnpm db:seed`: loads reference data only (docs/04): crops, aliases, villages, markets,
 * road distances and the transport rate. No buyers, users, listings or prices are seeded.
 */

const OSRM = "https://router.project-osrm.org/route/v1/driving";
const USER_AGENT = "SpeakYield-reference-data/0.1 (one-off seed)";

/** Public OSRM demo server: at most one request a second, identified client (its usage policy). */
async function osrmRoadKm(from: { lat: number; lng: number }, to: { lat: number; lng: number }): Promise<number> {
  const url = `${OSRM}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
  const response = await fetch(url, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(15_000) });
  const body = (await response.json()) as { code?: string; routes?: { distance: number }[] };
  const meters = body.routes?.[0]?.distance;
  if (body.code !== "Ok" || meters === undefined) throw new Error(`OSRM returned ${body.code ?? response.status}`);
  return Math.round(meters / 100) / 10;
}

async function main() {
  if (VILLAGES.length === 0 || MARKETS.length === 0) {
    throw new Error("drizzle/reference-data.ts has no villages or markets yet (markets come from eval/price-coverage.md).");
  }
  const { db, pool } = createDb(requireEnv("DATABASE_URL"), { poolMax: 1, statementTimeoutMs: 30_000 });
  try {
    const result = await seedReference(
      db,
      { crops: CROPS, villages: VILLAGES, markets: MARKETS, transportRate: TRANSPORT_RATE },
      osrmRoadKm,
      { label: "OSRM demo server (router.project-osrm.org), OpenStreetMap data (ODbL)", pauseMs: 1_100, log: console.log },
    );
    console.log(`Seeded ${result.crops} crops, ${result.villages} villages, ${result.markets} markets, ${result.newDistances} new distances, 1 transport rate.`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed failed.");
  process.exit(1);
});
