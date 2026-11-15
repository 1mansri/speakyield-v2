import { parseArgs } from "node:util";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "../src/adapters/db/client";
import { DrizzlePriceWriter } from "../src/adapters/db/priceWriter";
import { crops, markets } from "../src/adapters/db/schema";
import { isIsoDate } from "../src/core/domain/dates";
import { rupeesToPaise } from "../src/core/domain/price";
import { requireEnv } from "../src/composition/env";

/**
 * `pnpm prices:report`: records a real price a team member collected at a named market on a
 * named date (docs/04). It is stored as source `field_report` and shown as "टीम द्वारा दर्ज भाव".
 *
 *   pnpm prices:report --crop parwal --market samastipur --date 2026-11-15 \
 *     --modal 2000 --min 1800 --max 2200 --by "Team member name" --note "asked 3 traders at the yard"
 *
 * Prices are rupees per quintal, as mandis quote them (₹20 a kg = 2000).
 */

const args = z
  .object({
    crop: z.string().min(1),
    market: z.string().min(1),
    date: z.string().refine(isIsoDate, "date must be YYYY-MM-DD"),
    modal: z.coerce.number().positive(),
    min: z.coerce.number().positive().optional(),
    max: z.coerce.number().positive().optional(),
    by: z.string().min(2, "say who collected the price"),
    note: z.string().min(3, "say how the price was collected"),
  })
  .refine((a) => (a.min ?? a.modal) <= a.modal && a.modal <= (a.max ?? a.modal), "need min <= modal <= max");

async function main() {
  const { values } = parseArgs({
    options: Object.fromEntries(["crop", "market", "date", "modal", "min", "max", "by", "note"].map((k) => [k, { type: "string" as const }])),
  });
  const input = args.parse(values);

  const { db, pool } = createDb(requireEnv("DATABASE_URL"), { poolMax: 1, statementTimeoutMs: 10_000 });
  try {
    const [found] = await db
      .select({ cropId: crops.id, marketId: markets.id })
      .from(crops)
      .innerJoin(markets, eq(markets.slug, input.market))
      .where(and(eq(crops.slug, input.crop)));
    if (!found) throw new Error(`Unknown crop "${input.crop}" or market "${input.market}" (use the slugs from the seed).`);

    await new DrizzlePriceWriter(db).upsertMany([
      {
        cropId: found.cropId,
        marketId: found.marketId,
        priceDate: input.date,
        minPaisePerQtl: rupeesToPaise(input.min ?? input.modal),
        maxPaisePerQtl: rupeesToPaise(input.max ?? input.modal),
        modalPaisePerQtl: rupeesToPaise(input.modal),
        source: "field_report",
        sourceRef: `Team field report by ${input.by}: ${input.note}`,
        fetchedAt: new Date().toISOString(),
      },
    ]);
    console.log(`Recorded field price: ${input.crop} at ${input.market} on ${input.date}, modal Rs ${input.modal}/quintal.`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof z.ZodError ? error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("\n") : error instanceof Error ? error.message : "Failed.");
  process.exit(1);
});
