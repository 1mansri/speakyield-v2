import type { FeedReference } from "../ports/feedReferenceRepo";
import { rupeesToPaise, type PriceRow, type RawPrice } from "../domain/price";

const key = (...parts: (string | number)[]) => parts.map((p) => String(p).trim().toLowerCase()).join("|");

export interface FeedMatch {
  rows: PriceRow[];
  /** Feed rows that are not one of our crops in one of our markets. */
  unmatched: number;
  /** Rows dropped because the feed's numbers were impossible (zero, min above max, or modal outside min–max). */
  invalid: number;
}

/**
 * Turns feed rows into price rows for our crops and markets.
 *
 * A market may report several varieties or grades of one crop on one day. We keep one real
 * reported row, never an average we computed: the row with the lower-median modal price,
 * and its variety and grade go into `sourceRef`.
 */
export function feedRowsToPrices(raw: RawPrice[], reference: FeedReference, fetchedAt: string): FeedMatch {
  const cropByName = new Map(reference.crops.map((c) => [key(c.agmarknetName), c.id]));
  const marketByName = new Map(reference.markets.map((m) => [key(m.district, m.agmarknetMarket), m.id]));

  const groups = new Map<string, { cropId: number; marketId: number; rows: RawPrice[] }>();
  let unmatched = 0;
  let invalid = 0;

  for (const r of raw) {
    const cropId = cropByName.get(key(r.commodity));
    const marketId = marketByName.get(key(r.district, r.market));
    if (cropId === undefined || marketId === undefined) {
      unmatched += 1;
      continue;
    }
    // The modal is the number we store and speak; one outside min–max is a data-entry error
    // (an extra digit), not a price. None of the 304 rows read from Sep to Nov 2026 was outside.
    const sane =
      r.minRsPerQtl > 0 &&
      r.minRsPerQtl <= r.maxRsPerQtl &&
      r.modalRsPerQtl >= r.minRsPerQtl &&
      r.modalRsPerQtl <= r.maxRsPerQtl;
    if (!sane) {
      invalid += 1;
      continue;
    }
    const k = key(cropId, marketId, r.arrivalDate);
    const group = groups.get(k) ?? { cropId, marketId, rows: [] };
    group.rows.push(r);
    groups.set(k, group);
  }

  const rows: PriceRow[] = [...groups.values()].map(({ cropId, marketId, rows: candidates }) => {
    const sorted = [...candidates].sort(
      (a, b) => a.modalRsPerQtl - b.modalRsPerQtl || a.variety.localeCompare(b.variety) || a.grade.localeCompare(b.grade),
    );
    const chosen = sorted[Math.floor((sorted.length - 1) / 2)]!;
    return {
      cropId,
      marketId,
      priceDate: chosen.arrivalDate,
      minPaisePerQtl: rupeesToPaise(chosen.minRsPerQtl),
      maxPaisePerQtl: rupeesToPaise(chosen.maxRsPerQtl),
      modalPaisePerQtl: rupeesToPaise(chosen.modalRsPerQtl),
      source: "agmarknet",
      sourceRef: `data.gov.in ${chosen.resource}; variety ${chosen.variety}; grade ${chosen.grade}`,
      fetchedAt,
    };
  });

  return { rows, unmatched, invalid };
}
