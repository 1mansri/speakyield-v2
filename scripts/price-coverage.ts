import { writeFileSync } from "node:fs";
import { addDays, istDate, type IsoDate } from "../src/core/domain/dates";
import type { RawPrice } from "../src/core/domain/price";
import { config } from "../src/composition/config";
import { container } from "../src/composition/container";

/**
 * `pnpm prices:coverage`: the coverage probe (docs/04, docs/07 Phase 0 task 4).
 * Reads one week of the data.gov.in feed for Bihar and records which markets report which of
 * our crops and how fresh they are. Writes eval/price-coverage.md (dossier evidence) and
 * eval/price-coverage.json (the counts the seed's market choice is based on).
 */

const DAYS = 7;

/** Our seven crops (docs/01) and patterns for how the feed might name them. */
const OUR_CROPS: { slug: string; label: string; pattern: RegExp }[] = [
  { slug: "parwal", label: "परवल (pointed gourd)", pattern: /parval|parwal|pointed/i },
  { slug: "bhindi", label: "भिंडी (okra)", pattern: /bhindi|ladies/i },
  { slug: "phool-gobhi", label: "फूलगोभी (cauliflower)", pattern: /cauli/i },
  { slug: "kheera", label: "खीरा (cucumber)", pattern: /cucumb|kheera|khira/i },
  { slug: "mirch", label: "मिर्च (green chilli)", pattern: /chil+i/i },
  { slug: "aloo", label: "आलू (potato)", pattern: /potato/i },
  { slug: "makka", label: "मक्का (maize)", pattern: /maize/i },
];

type Cell = { dates: Set<IsoDate>; commodities: Set<string>; modals: number[] };

async function main() {
  const source = container.priceSource();
  const today = istDate(new Date());
  const dates = Array.from({ length: DAYS }, (_, i) => addDays(today, -i));

  const rows: RawPrice[] = [];
  const perDay: { date: IsoDate; rows: number; markets: number; error?: string }[] = [];
  for (const date of dates) {
    // One date at a time: the feed is rate-limited.
    try {
      const day = await source.fetchDaily(date, config.agmarknet.state);
      rows.push(...day);
      perDay.push({ date, rows: day.length, markets: new Set(day.map((r) => `${r.district}|${r.market}`)).size });
    } catch (error) {
      perDay.push({ date, rows: 0, markets: 0, error: error instanceof Error ? error.message : "failed" });
    }
  }

  const allCommodities = [...new Set(rows.map((r) => r.commodity))].sort();
  const commodityToCrop = new Map<string, string>();
  for (const c of allCommodities) {
    const crop = OUR_CROPS.find((o) => o.pattern.test(c));
    if (crop) commodityToCrop.set(c, crop.slug);
  }

  const markets = new Map<string, { district: string; market: string; crops: Map<string, Cell>; days: Set<IsoDate> }>();
  for (const r of rows) {
    const k = `${r.district}|${r.market}`;
    const m = markets.get(k) ?? { district: r.district, market: r.market, crops: new Map<string, Cell>(), days: new Set<IsoDate>() };
    m.days.add(r.arrivalDate);
    const slug = commodityToCrop.get(r.commodity);
    if (slug) {
      const cell = m.crops.get(slug) ?? { dates: new Set<IsoDate>(), commodities: new Set<string>(), modals: [] };
      cell.dates.add(r.arrivalDate);
      cell.commodities.add(r.commodity);
      cell.modals.push(r.modalRsPerQtl);
      m.crops.set(slug, cell);
    }
    markets.set(k, m);
  }

  const ranked = [...markets.values()]
    .map((m) => ({ ...m, ourCrops: m.crops.size, cropDays: [...m.crops.values()].reduce((n, c) => n + c.dates.size, 0) }))
    .sort((a, b) => b.ourCrops - a.ourCrops || b.cropDays - a.cropDays || a.market.localeCompare(b.market));

  const newest = (cell?: Cell) => (cell ? [...cell.dates].sort().at(-1)! : "");
  const median = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.floor((s.length - 1) / 2)];
  };

  const lines: string[] = [];
  lines.push("# Price coverage probe: Bihar, data.gov.in Agmarknet");
  lines.push("");
  lines.push(`Generated ${new Date().toISOString()} by \`pnpm prices:coverage\` (scripts/price-coverage.ts).`);
  lines.push(`Window: ${dates.at(-1)} to ${today} (${DAYS} days, India time). State filter: ${config.agmarknet.state}.`);
  lines.push(
    `Sources: data.gov.in resources \`${config.agmarknet.historyResourceId}\` (history, filtered by arrival date) and \`${config.agmarknet.dailyResourceId}\` (today only).`,
  );
  lines.push("Prices in the feed are rupees per quintal (Agmarknet convention; the data.gov.in pages do not state the unit).");
  lines.push("");
  lines.push("## Feed volume per day");
  lines.push("");
  lines.push("| Date | Bihar rows | Bihar markets reporting | Note |");
  lines.push("|---|---|---|---|");
  for (const d of perDay) lines.push(`| ${d.date} | ${d.rows} | ${d.markets} | ${d.error ?? ""} |`);
  lines.push("");
  lines.push("## How the feed names our crops");
  lines.push("");
  lines.push("| Our crop | Feed commodity names seen in Bihar this week | Markets reporting it |");
  lines.push("|---|---|---|");
  for (const crop of OUR_CROPS) {
    const names = allCommodities.filter((c) => commodityToCrop.get(c) === crop.slug);
    const count = ranked.filter((m) => m.crops.has(crop.slug)).length;
    lines.push(`| ${crop.label} | ${names.length ? names.map((n) => `\`${n}\``).join(", ") : "**none**"} | ${count} |`);
  }
  lines.push("");
  lines.push("## Markets that reported at least one of our crops");
  lines.push("");
  lines.push("Each cell: days reported out of 7 · newest date · median modal ₹/quintal.");
  lines.push("");
  lines.push(`| District | Market (feed spelling) | ${OUR_CROPS.map((c) => c.slug).join(" | ")} |`);
  lines.push(`|---|---|${OUR_CROPS.map(() => "---").join("|")}|`);
  for (const m of ranked.filter((x) => x.ourCrops > 0)) {
    const cells = OUR_CROPS.map((c) => {
      const cell = m.crops.get(c.slug);
      return cell ? `${cell.dates.size} · ${newest(cell)} · ${median(cell.modals)}` : "–";
    });
    lines.push(`| ${m.district} | ${m.market} | ${cells.join(" | ")} |`);
  }
  lines.push("");
  const silent = ranked.filter((x) => x.ourCrops === 0);
  lines.push(`## Bihar markets in the feed this week with none of our crops (${silent.length})`);
  lines.push("");
  lines.push(silent.map((m) => `${m.market} (${m.district})`).join(", ") || "None.");
  lines.push("");
  lines.push("## Gaps");
  lines.push("");
  for (const crop of OUR_CROPS) {
    if (!ranked.some((m) => m.crops.has(crop.slug))) {
      lines.push(`- ${crop.label}: no Bihar market reported it this week. The app says "भाव अभी उपलब्ध नहीं" unless the team records a field price.`);
    }
  }
  lines.push("");

  writeFileSync("eval/price-coverage.md", lines.join("\n"));
  writeFileSync(
    "eval/price-coverage.json",
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        window: { from: dates.at(-1), to: today },
        perDay,
        commodities: allCommodities,
        cropNames: Object.fromEntries(OUR_CROPS.map((c) => [c.slug, allCommodities.filter((n) => commodityToCrop.get(n) === c.slug)])),
        markets: ranked.map((m) => ({
          district: m.district,
          market: m.market,
          daysInFeed: m.days.size,
          crops: Object.fromEntries(
            [...m.crops.entries()].map(([slug, c]) => [slug, { days: c.dates.size, newest: newest(c), commodities: [...c.commodities] }]),
          ),
        })),
      },
      null,
      2,
    ),
  );
  console.log(`Wrote eval/price-coverage.md: ${rows.length} rows, ${markets.size} markets, ${ranked.filter((m) => m.ourCrops > 0).length} with our crops.`);
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Coverage probe failed.");
  process.exit(1);
});
