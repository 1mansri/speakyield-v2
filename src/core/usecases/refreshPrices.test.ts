import { describe, expect, it } from "vitest";
import type { IsoDate } from "../domain/dates";
import type { PriceRow, RawPrice } from "../domain/price";
import type { Logger } from "../ports/logger";
import type { PriceSource } from "../ports/priceSource";
import { PriceRefreshIncomplete, refreshPrices, type RefreshPricesDeps } from "./refreshPrices";

const quiet: Logger = { info: () => {}, warn: () => {}, error: () => {} };

const row = (date: IsoDate, modal = 1400): RawPrice => ({
  state: "Bihar",
  district: "Samastipur",
  market: "Samastipur",
  commodity: "Potato",
  variety: "Local",
  grade: "FAQ",
  arrivalDate: date,
  minRsPerQtl: 1000,
  maxRsPerQtl: 2000,
  modalRsPerQtl: modal,
  resource: "r",
});

function setup(source: PriceSource) {
  const written: PriceRow[][] = [];
  const asked: IsoDate[] = [];
  const deps: RefreshPricesDeps = {
    source: {
      fetchDaily: (date, state) => {
        asked.push(date);
        return source.fetchDaily(date, state);
      },
    },
    reference: {
      feedReference: async () => ({
        crops: [{ id: 2, agmarknetName: "Potato" }],
        markets: [{ id: 10, district: "Samastipur", agmarknetMarket: "Samastipur" }],
      }),
    },
    writer: {
      upsertMany: async (rows) => {
        written.push(rows);
        return rows.length;
      },
    },
    clock: { now: () => new Date("2026-11-15T13:30:00Z") },
    logger: quiet,
    state: "Bihar",
    days: 3,
    concurrency: 3,
  };
  return { deps, written, asked };
}

describe("refreshPrices", () => {
  it("reads today and the previous days in India time, and writes our rows in one call", async () => {
    const { deps, written, asked } = setup({ fetchDaily: async (date) => [row(date)] });
    const summary = await refreshPrices(deps);
    expect(asked.sort()).toEqual(["2026-11-13", "2026-11-14", "2026-11-15"]);
    expect(written).toHaveLength(1);
    expect(summary).toMatchObject({ fetched: 3, matched: 3, upserted: 3, failedDates: [] });
  });

  it("does not call the writer when the feed has nothing for us", async () => {
    const { deps, written } = setup({ fetchDaily: async () => [] });
    const summary = await refreshPrices(deps);
    expect(written).toHaveLength(0);
    expect(summary.upserted).toBe(0);
  });

  it("writes the dates it could read, then fails so the job is retried", async () => {
    const { deps, written } = setup({
      fetchDaily: async (date) => {
        if (date === "2026-11-15") throw new Error("feed timeout");
        return [row(date)];
      },
    });
    const error = await refreshPrices(deps).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PriceRefreshIncomplete);
    expect((error as PriceRefreshIncomplete).summary.failedDates).toEqual(["2026-11-15"]);
    expect(written[0]).toHaveLength(2);
  });

  it("backfills many days with at most `concurrency` feed reads at once, still in one write", async () => {
    let inFlight = 0;
    let peak = 0;
    const { deps, written, asked } = setup({
      fetchDaily: async (date) => {
        inFlight += 1;
        peak = Math.max(peak, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 1));
        inFlight -= 1;
        return [row(date)];
      },
    });
    const summary = await refreshPrices({ ...deps, days: 60, concurrency: 3 });
    expect(asked).toHaveLength(60);
    expect(new Set(asked).size).toBe(60);
    expect(asked.at(-1)).toBe("2026-09-17");
    expect(peak).toBe(3);
    expect(written).toHaveLength(1);
    expect(summary).toMatchObject({ fetched: 60, upserted: 60, failedDates: [] });
  });
});
