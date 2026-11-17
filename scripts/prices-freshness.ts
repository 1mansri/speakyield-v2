import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { container } from "../src/composition/container";
import { isIsoDate } from "../src/core/domain/dates";
import { summariseFreshness } from "../src/core/pricing/freshness";

/**
 * `pnpm prices:freshness --since 2026-11-18`: how late the mandi feed is (D45, plan item 1 of
 * docs/research/same-day-prices.md). Reads each feed price's first-seen time, which the hourly
 * refresh records, and writes `eval/price-freshness.md`. Use a date on or after the day the hourly
 * job went live: older rows carry their fetch time, not when they first appeared.
 */
const { values } = parseArgs({ options: { since: { type: "string" } } });
const since = values.since ?? "";
if (!isIsoDate(since)) {
  console.error("--since must be a date like 2026-11-18 (the first full day of the hourly refresh).");
  process.exit(2);
}

const pct = (n: number, of: number) => (of === 0 ? "–" : `${Math.round((100 * n) / of)}%`);

container
  .priceFreshness(since)
  .then((rows) => {
    const s = summariseFreshness(rows);
    const lines = [
      "# Price freshness: when Bihar mandi prices reach the feed",
      "",
      `Generated ${container.clock.now().toISOString()} by \`pnpm prices:freshness --since ${since}\`. Feed prices (data.gov.in Agmarknet) dated ${since} or later; one price is one crop at one market on one day.`,
      "A time is when our hourly read (09:30–21:30 India time) first saw the price, so it is up to an hour after the upload. Prices first seen after 21:30 are counted on the next read.",
      "",
      `**${s.prices} prices: ${pct(s.sameDay, s.prices)} seen on their own day, ${pct(s.nextDay, s.prices)} the next day, ${pct(s.later, s.prices)} two or more days late.**`,
      "",
      "## Same-day prices seen by each hour (India time)",
      "",
      "| By | Seen | Share of same-day prices |",
      "|---|---|---|",
      ...s.sameDayByHour.map((h) => `| ${String(h.hour).padStart(2, "0")}:00 | ${h.seen} | ${pct(h.seen, s.sameDay)} |`),
      "",
      "## Each market",
      "",
      "| Market | Prices | Same day | Next day | 2+ days | Median time same-day prices appeared |",
      "|---|---|---|---|---|---|",
      ...s.markets.map((m) => `| ${m.market} | ${m.prices} | ${pct(m.sameDay, m.prices)} | ${pct(m.nextDay, m.prices)} | ${pct(m.later, m.prices)} | ${m.medianSameDayTime ?? "–"} |`),
      "",
    ];
    mkdirSync("eval", { recursive: true });
    writeFileSync("eval/price-freshness.md", lines.join("\n"));
    console.log(lines.slice(0, 8).join("\n"));
    console.log("Written to eval/price-freshness.md");
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Freshness report failed.");
    process.exit(1);
  });
