import { daysBetween, istDate } from "../domain/dates";
import type { FirstSeenPrice } from "../ports/priceFreshnessRepo";

/**
 * How late the mandi feed is (D45, docs/research/same-day-prices.md plan item 1): for each market,
 * how many of its prices we first saw on the price's own day, the next day, or later, and at what
 * time of day (India time) the same-day ones appeared. The hourly read sets the resolution: a time
 * means "seen by this read", up to an hour after the row reached the feed.
 */

export interface MarketFreshness {
  marketId: number;
  market: string;
  prices: number;
  sameDay: number;
  nextDay: number;
  later: number;
  /** Median India time ("14:30") at which same-day prices were first seen; null when there were none. */
  medianSameDayTime: string | null;
}

export interface FreshnessSummary {
  prices: number;
  sameDay: number;
  nextDay: number;
  later: number;
  /** For each India-time hour, how many same-day prices had been seen by then. */
  sameDayByHour: { hour: number; seen: number }[];
  markets: MarketFreshness[];
}

const IST_OFFSET_MIN = 330;

/** Minutes after India midnight. */
function istMinutes(instant: string): number {
  const d = new Date(instant);
  return (((d.getUTCHours() * 60 + d.getUTCMinutes() + IST_OFFSET_MIN) % 1440) + 1440) % 1440;
}

const clock = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
}

export const REPORT_HOURS = [10, 12, 14, 16, 18, 20, 22] as const;

export function summariseFreshness(rows: FirstSeenPrice[]): FreshnessSummary {
  const lag = (r: FirstSeenPrice) => Math.max(0, daysBetween(r.priceDate, istDate(new Date(r.firstSeenAt))));
  const byMarket = new Map<number, FirstSeenPrice[]>();
  for (const r of rows) byMarket.set(r.marketId, [...(byMarket.get(r.marketId) ?? []), r]);

  const count = (list: FirstSeenPrice[]) => ({
    prices: list.length,
    sameDay: list.filter((r) => lag(r) === 0).length,
    nextDay: list.filter((r) => lag(r) === 1).length,
    later: list.filter((r) => lag(r) >= 2).length,
  });

  const markets = [...byMarket.values()]
    .map((list): MarketFreshness => {
      const same = list.filter((r) => lag(r) === 0).map((r) => istMinutes(r.firstSeenAt));
      const m = median(same);
      return { marketId: list[0]!.marketId, market: list[0]!.market, ...count(list), medianSameDayTime: m === null ? null : clock(m) };
    })
    .sort((a, b) => b.sameDay / b.prices - a.sameDay / a.prices || b.prices - a.prices || a.market.localeCompare(b.market));

  const sameDayMinutes = rows.filter((r) => lag(r) === 0).map((r) => istMinutes(r.firstSeenAt));
  return {
    ...count(rows),
    sameDayByHour: REPORT_HOURS.map((hour) => ({ hour, seen: sameDayMinutes.filter((m) => m < hour * 60).length })),
    markets,
  };
}
