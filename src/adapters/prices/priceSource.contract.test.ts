import { describe, expect, it } from "vitest";
import { isIsoDate } from "@/core/domain/dates";
import type { RawPrice } from "@/core/domain/price";
import type { PriceSource } from "@/core/ports/priceSource";
import { AgmarknetSource } from "./agmarknetSource";
import { InMemoryPriceSource } from "./inMemoryPriceSource";
import { DAILY_ID, fakeDataGov, HISTORY_ID, type FeedFixture } from "./testing/fakeDataGovServer";

const TODAY = "15/11/2026";
/** The same day as TODAY, in India: the adapter reads the daily resource only for today and yesterday. */
const clock = { now: () => new Date("2026-11-15T12:00:00+05:30") };

const fixtures: FeedFixture[] = [
  { state: "Bihar", district: "Samastipur", market: "Samastipur", commodity: "Potato", variety: "Local", grade: "FAQ", date: TODAY, min: 1200, max: 1600, modal: 1400 },
  { state: "Bihar", district: "Samastipur", market: "Samastipur", commodity: "Potato", variety: "Local", grade: "FAQ", date: "14/11/2026", min: 1100, max: 1500, modal: 1300 },
  { state: "Bihar", district: "Darbhanga", market: "Darbhanga", commodity: "Cauliflower", variety: "Other", grade: "FAQ", date: "14/11/2026", min: 800, max: 1200, modal: 1000 },
  { state: "Gujarat", district: "Dahod", market: "Dahod", commodity: "Potato", variety: "Other", grade: "FAQ", date: "14/11/2026", min: 900, max: 1100, modal: 1000 },
];

const asRaw = (f: FeedFixture, resource: string): RawPrice => ({
  state: f.state,
  district: f.district,
  market: f.market,
  commodity: f.commodity,
  variety: f.variety,
  grade: f.grade,
  arrivalDate: `${f.date.slice(6)}-${f.date.slice(3, 5)}-${f.date.slice(0, 2)}`,
  minRsPerQtl: f.min,
  maxRsPerQtl: f.max,
  modalRsPerQtl: f.modal,
  resource,
});

const agmarknet = (fetchFn: typeof fetch, pageSize = 1000) =>
  new AgmarknetSource({
    apiKey: "test-key-not-real",
    baseUrl: "https://api.example.test/resource",
    dailyResourceId: DAILY_ID,
    historyResourceId: HISTORY_ID,
    pageSize,
    maxPages: 10,
    timeoutMs: 1_000,
    clock,
    fetch: fetchFn,
  });

const implementations: Record<string, () => PriceSource> = {
  agmarknet: () => agmarknet(fakeDataGov(fixtures, { today: TODAY }).fetchFn),
  "in-memory": () => new InMemoryPriceSource(fixtures.map((f) => asRaw(f, "fixture"))),
};

for (const [name, make] of Object.entries(implementations)) {
  describe(`PriceSource contract: ${name}`, () => {
    it("returns only rows for the asked date and state", async () => {
      const rows = await make().fetchDaily("2026-11-14", "Bihar");
      expect(rows.map((r) => `${r.market}/${r.commodity}`).sort()).toEqual(["Darbhanga/Cauliflower", "Samastipur/Potato"]);
      expect(rows.every((r) => r.arrivalDate === "2026-11-14" && r.state === "Bihar")).toBe(true);
    });

    it("returns today's rows", async () => {
      const rows = await make().fetchDaily("2026-11-15", "Bihar");
      expect(rows).toHaveLength(1);
      expect(rows[0]!.modalRsPerQtl).toBe(1400);
    });

    it("returns ISO dates and numeric rupee prices", async () => {
      const rows = await make().fetchDaily("2026-11-14", "Bihar");
      for (const r of rows) {
        expect(isIsoDate(r.arrivalDate)).toBe(true);
        expect(typeof r.modalRsPerQtl).toBe("number");
      }
    });

    it("returns an empty list for a day with no reports", async () => {
      expect(await make().fetchDaily("2026-11-01", "Bihar")).toEqual([]);
    });
  });
}

describe("AgmarknetSource", () => {
  it("reads every page", async () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ ...fixtures[1]!, market: `Market ${i}` }));
    const server = fakeDataGov(many, { today: TODAY });
    const rows = await agmarknet(server.fetchFn, 3).fetchDaily("2026-11-14", "Bihar");
    expect(rows).toHaveLength(7);
    expect(server.calls.filter((u) => u.pathname.endsWith(HISTORY_ID))).toHaveLength(3);
  });

  it("filters the history resource by state and DD-MM-YYYY date", async () => {
    const server = fakeDataGov(fixtures, { today: TODAY });
    await agmarknet(server.fetchFn).fetchDaily("2026-11-14", "Bihar");
    const history = server.calls.find((u) => u.pathname.endsWith(HISTORY_ID))!;
    expect(history.searchParams.get("filters[State]")).toBe("Bihar");
    expect(history.searchParams.get("filters[Arrival_Date]")).toBe("14-11-2026");
  });

  it("accepts prices sent as strings", async () => {
    const server = fakeDataGov(fixtures, { today: TODAY, stringPrices: true });
    const rows = await agmarknet(server.fetchFn).fetchDaily("2026-11-14", "Bihar");
    expect(rows.find((r) => r.commodity === "Potato")!.modalRsPerQtl).toBe(1300);
  });

  it("keeps one copy of a row present in both resources", async () => {
    const both: typeof fetch = async (input) => {
      const url = new URL(String(input));
      const record = url.pathname.endsWith(DAILY_ID)
        ? { state: "Bihar", district: "Samastipur", market: "Samastipur", commodity: "Potato", variety: "Local", grade: "FAQ", arrival_date: TODAY, min_price: 1, max_price: 2, modal_price: 1 }
        : { State: "Bihar", District: "Samastipur", Market: "Samastipur", Commodity: "Potato", Variety: "Local", Grade: "FAQ", Arrival_Date: TODAY, Min_Price: 1, Max_Price: 2, Modal_Price: 1 };
      return Response.json({ total: 1, records: [record] });
    };
    expect(await agmarknet(both).fetchDaily("2026-11-15", "Bihar")).toHaveLength(1);
  });

  it("skips malformed records instead of failing the whole read", async () => {
    const odd: typeof fetch = async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith(DAILY_ID)) return Response.json({ total: 0, records: [] });
      return Response.json({
        total: 2,
        records: [
          { State: "Bihar", District: "Samastipur", Market: "Samastipur", Commodity: "Potato", Variety: "Local", Grade: "FAQ", Arrival_Date: "14/11/2026", Min_Price: "NR", Max_Price: 2, Modal_Price: 1 },
          { State: "Bihar", District: "Samastipur", Market: "Samastipur", Commodity: "Potato", Variety: "Local", Grade: "FAQ", Arrival_Date: "not a date", Min_Price: 1, Max_Price: 2, Modal_Price: 1 },
        ],
      });
    };
    expect(await agmarknet(odd).fetchDaily("2026-11-14", "Bihar")).toEqual([]);
  });

  it("fails on an API error and never puts the key in the message", async () => {
    const server = fakeDataGov(fixtures, { today: TODAY, failWith: "Rate limit exceeded" });
    const error = await agmarknet(server.fetchFn).fetchDaily("2026-11-14", "Bihar").catch((e: unknown) => e);
    expect(String(error)).toContain("Rate limit exceeded");
    expect(String(error)).not.toContain("test-key-not-real");
  });

  it("reads the daily resource only for today and yesterday; older dates read history alone", async () => {
    const resourcesRead = async (date: string) => {
      const server = fakeDataGov(fixtures, { today: TODAY });
      await agmarknet(server.fetchFn).fetchDaily(date, "Bihar");
      return server.calls.map((u) => (u.pathname.endsWith(DAILY_ID) ? "daily" : "history")).sort();
    };
    expect(await resourcesRead("2026-11-15")).toEqual(["daily", "history"]);
    expect(await resourcesRead("2026-11-14")).toEqual(["daily", "history"]);
    expect(await resourcesRead("2026-11-13")).toEqual(["history"]);
    expect(await resourcesRead("2026-09-20")).toEqual(["history"]);
  });

  it("fails with a timeout message when the API is slow", async () => {
    const slow: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal!.reason));
      });
    const source = new AgmarknetSource({
      apiKey: "test-key-not-real",
      baseUrl: "https://api.example.test/resource",
      dailyResourceId: DAILY_ID,
      historyResourceId: HISTORY_ID,
      pageSize: 10,
      maxPages: 2,
      timeoutMs: 50,
      clock,
      fetch: slow,
    });
    await expect(source.fetchDaily("2026-11-14", "Bihar")).rejects.toThrow(/timed out after 50 ms/);
  });
});
