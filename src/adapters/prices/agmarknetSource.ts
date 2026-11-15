import { z } from "zod";
import { addDays, fromIndianDate, istDate, toIndianDate, type IsoDate } from "@/core/domain/dates";
import type { RawPrice } from "@/core/domain/price";
import type { Clock } from "@/core/ports/clock";
import type { PriceSource } from "@/core/ports/priceSource";

/**
 * data.gov.in Agmarknet feed (D6). Two resources of the same feed are read:
 * - the daily resource, which holds today's rows only (lowercase field names);
 * - the history resource, filterable by arrival date (capitalised field names).
 * Field names, filters and date formats checked against the live API on 15 Nov 2026.
 * The API key travels in the query string, so no URL is ever put in an error or a log.
 */

export type AgmarknetOptions = {
  apiKey: string;
  baseUrl: string;
  dailyResourceId: string;
  historyResourceId: string;
  pageSize: number;
  maxPages: number;
  timeoutMs: number;
  /** Decides which dates the daily resource can hold (today in India, and yesterday as a margin). */
  clock: Clock;
  fetch?: typeof fetch;
};

const text = z.preprocess((v) => (v == null ? "" : String(v)), z.string());
const rupees = z.coerce.number().finite();

const dailyRecord = z.object({
  state: text,
  district: text,
  market: text,
  commodity: text,
  variety: text,
  grade: text,
  arrival_date: z.string(),
  min_price: rupees,
  max_price: rupees,
  modal_price: rupees,
});

const historyRecord = z.object({
  State: text,
  District: text,
  Market: text,
  Commodity: text,
  Variety: text,
  Grade: text,
  Arrival_Date: z.string(),
  Min_Price: rupees,
  Max_Price: rupees,
  Modal_Price: rupees,
});

const pageSchema = z.object({
  total: z.coerce.number().optional(),
  records: z.array(z.unknown()),
});
const errorSchema = z.object({ error: z.string() });

export class AgmarknetError extends Error {}

export class AgmarknetSource implements PriceSource {
  private readonly fetchFn: typeof fetch;

  constructor(private readonly options: AgmarknetOptions) {
    this.fetchFn = options.fetch ?? globalThis.fetch;
  }

  async fetchDaily(date: IsoDate, state: string): Promise<RawPrice[]> {
    const { dailyResourceId, historyResourceId, clock } = this.options;
    // The daily resource holds today's rows only: reading it for an older date doubles the
    // requests to a rate-limited feed, and its failure would discard a good history read.
    const dailyMayHold = date >= addDays(istDate(clock.now()), -1);
    const [daily, history] = await Promise.all([
      dailyMayHold ? this.readAll(dailyResourceId, { "filters[state.keyword]": state }) : Promise.resolve([]),
      this.readAll(historyResourceId, { "filters[State]": state, "filters[Arrival_Date]": toIndianDate(date) }),
    ]);

    const rows = [
      ...history.flatMap((r) => this.fromHistory(r, historyResourceId)),
      ...daily.flatMap((r) => this.fromDaily(r, dailyResourceId)),
    ].filter((r) => r.arrivalDate === date && r.state.toLowerCase() === state.toLowerCase());

    // The two resources overlap on recent days; keep one copy of each reported row.
    const seen = new Set<string>();
    return rows.filter((r) => {
      const k = [r.district, r.market, r.commodity, r.variety, r.grade, r.arrivalDate].join("|").toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  private fromDaily(record: unknown, resource: string): RawPrice[] {
    const r = dailyRecord.safeParse(record);
    const arrivalDate = r.success ? fromIndianDate(r.data.arrival_date) : null;
    if (!r.success || !arrivalDate) return [];
    const d = r.data;
    return [
      {
        state: d.state,
        district: d.district,
        market: d.market,
        commodity: d.commodity,
        variety: d.variety,
        grade: d.grade,
        arrivalDate,
        minRsPerQtl: d.min_price,
        maxRsPerQtl: d.max_price,
        modalRsPerQtl: d.modal_price,
        resource,
      },
    ];
  }

  private fromHistory(record: unknown, resource: string): RawPrice[] {
    const r = historyRecord.safeParse(record);
    const arrivalDate = r.success ? fromIndianDate(r.data.Arrival_Date) : null;
    if (!r.success || !arrivalDate) return [];
    const d = r.data;
    return [
      {
        state: d.State,
        district: d.District,
        market: d.Market,
        commodity: d.Commodity,
        variety: d.Variety,
        grade: d.Grade,
        arrivalDate,
        minRsPerQtl: d.Min_Price,
        maxRsPerQtl: d.Max_Price,
        modalRsPerQtl: d.Modal_Price,
        resource,
      },
    ];
  }

  /** Reads every page of a filtered resource. Throws on HTTP, API or timeout errors. */
  private async readAll(resourceId: string, filters: Record<string, string>): Promise<unknown[]> {
    const { pageSize, maxPages } = this.options;
    const records: unknown[] = [];
    for (let page = 0; page < maxPages; page += 1) {
      const { total, records: batch } = await this.readPage(resourceId, filters, page * pageSize);
      records.push(...batch);
      const done = batch.length < pageSize || (total !== undefined && records.length >= total);
      if (done) return records;
    }
    throw new AgmarknetError(`Resource ${resourceId} has more than ${maxPages} pages for these filters`);
  }

  private async readPage(resourceId: string, filters: Record<string, string>, offset: number) {
    const { apiKey, baseUrl, pageSize, timeoutMs } = this.options;
    const url = new URL(`${baseUrl}/${resourceId}`);
    url.searchParams.set("api-key", apiKey);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", String(pageSize));
    url.searchParams.set("offset", String(offset));
    for (const [k, v] of Object.entries(filters)) url.searchParams.set(k, v);

    let response: Response;
    try {
      response = await this.fetchFn(url, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: "application/json" } });
    } catch (error) {
      const reason = error instanceof Error && error.name === "TimeoutError" ? `timed out after ${timeoutMs} ms` : "network error";
      throw new AgmarknetError(`data.gov.in ${resourceId} offset ${offset}: ${reason}`);
    }

    const body: unknown = await response.json().catch(() => null);
    const apiError = errorSchema.safeParse(body);
    if (!response.ok || apiError.success) {
      const detail = apiError.success ? apiError.data.error : `HTTP ${response.status}`;
      throw new AgmarknetError(`data.gov.in ${resourceId} offset ${offset}: ${detail}`);
    }
    const page = pageSchema.safeParse(body);
    if (!page.success) throw new AgmarknetError(`data.gov.in ${resourceId} offset ${offset}: unexpected response shape`);
    return page.data;
  }
}
