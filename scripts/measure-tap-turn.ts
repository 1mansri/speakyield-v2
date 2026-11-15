import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { z } from "zod";

/**
 * Region measurement (D35): times tap turns against one or more running copies of the app,
 * e.g. a `bom1` and a `sin1` deployment on the same database.
 *   node --import tsx scripts/measure-tap-turn.ts --turns 20 https://a.vercel.app https://b.vercel.app
 * For each URL: one session, a few warm-up turns (cold start, database wake-up) that are not
 * counted, then `--turns` timed turns. "client" is the round trip seen from this machine;
 * "server" is the turn's own total from the response trace (database time included).
 * Each run leaves one session and its turns in the database; the session ids are printed so
 * they can be deleted and do not count as farmer use.
 */

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { turns: { type: "string", default: "20" }, warmup: { type: "string", default: "3" } },
});
const turns = z.coerce.number().int().min(1).max(200).parse(values.turns);
const warmup = z.coerce.number().int().min(0).max(20).parse(values.warmup);
const urls = z.array(z.url()).min(1).parse(positionals);

const CROPS = ["parwal", "bhindi", "phool-gobhi", "kheera", "mirch", "aloo", "makka"];
const turnSchema = z.object({ trace: z.array(z.object({ step: z.string(), ms: z.number() })) });

const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]!);
};

async function measure(base: string) {
  const origin = new URL(base).origin;
  const start = await fetch(`${origin}/api/v1/session`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ firstVisit: false }),
  });
  if (!start.ok) throw new Error(`${origin}: session start returned HTTP ${start.status}`);
  const { sessionId } = z.object({ sessionId: z.string() }).parse(await start.json());
  const cookie = (start.headers.get("set-cookie") ?? "").split(";")[0]!;

  const client: number[] = [];
  const server: number[] = [];
  for (let i = 0; i < warmup + turns; i++) {
    const t0 = performance.now();
    const res = await fetch(`${origin}/api/v1/tap/turn`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ clientTurnId: randomUUID(), action: "ask_price", payload: { crop: CROPS[i % CROPS.length] } }),
    });
    const body: unknown = await res.json();
    const ms = performance.now() - t0;
    if (!res.ok) throw new Error(`${origin}: tap turn returned HTTP ${res.status}`);
    if (i < warmup) continue;
    client.push(ms);
    server.push(turnSchema.parse(body).trace.find((s) => s.step === "total")?.ms ?? Number.NaN);
  }
  return { origin, sessionId, client, server };
}

async function main() {
  for (const url of urls) {
    const r = await measure(url);
    console.log(
      `${r.origin}  turns ${r.client.length}  client median ${pct(r.client, 50)} ms, p90 ${pct(r.client, 90)} ms  ` +
        `server median ${pct(r.server, 50)} ms, p90 ${pct(r.server, 90)} ms  session ${r.sessionId}`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Measurement failed.");
  process.exit(1);
});
