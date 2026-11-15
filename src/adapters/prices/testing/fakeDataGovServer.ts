/**
 * Test-only stand-in for api.data.gov.in. It filters and pages like the real API and answers
 * in each resource's real shape (field casing as observed on 15 Nov 2026), so the adapter's
 * parsing is tested without a network call or a key.
 */
export type FeedFixture = {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  /** DD/MM/YYYY, as the API returns it. */
  date: string;
  min: number;
  max: number;
  modal: number;
};

export const DAILY_ID = "daily-resource";
export const HISTORY_ID = "history-resource";

export function fakeDataGov(rows: FeedFixture[], opts: { today: string; failWith?: string; stringPrices?: boolean }) {
  const calls: URL[] = [];
  const fetchFn: typeof fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    calls.push(url);
    if (opts.failWith) return Response.json({ error: opts.failWith }, { status: 200 });

    const resource = url.pathname.split("/").pop();
    const limit = Number(url.searchParams.get("limit"));
    const offset = Number(url.searchParams.get("offset"));
    const price = (n: number) => (opts.stringPrices ? String(n) : n);

    let matching: Record<string, unknown>[];
    if (resource === DAILY_ID) {
      const state = url.searchParams.get("filters[state.keyword]");
      matching = rows
        .filter((r) => r.date === opts.today && (!state || r.state === state))
        .map((r) => ({
          state: r.state,
          district: r.district,
          market: r.market,
          commodity: r.commodity,
          variety: r.variety,
          grade: r.grade,
          arrival_date: r.date,
          min_price: r.min,
          max_price: r.max,
          modal_price: r.modal,
        }));
    } else if (resource === HISTORY_ID) {
      const state = url.searchParams.get("filters[State]");
      const date = url.searchParams.get("filters[Arrival_Date]")?.replaceAll("-", "/");
      matching = rows
        .filter((r) => r.date !== opts.today && (!state || r.state === state) && (!date || r.date === date))
        .map((r) => ({
          Arrival_Date: r.date,
          Commodity: r.commodity,
          Commodity_Code: 1,
          District: r.district,
          Grade: r.grade,
          Market: r.market,
          Max_Price: price(r.max),
          Min_Price: price(r.min),
          Modal_Price: price(r.modal),
          State: r.state,
          Variety: r.variety,
        }));
    } else {
      return new Response("not found", { status: 404 });
    }
    const records = matching.slice(offset, offset + limit);
    return Response.json({ status: "ok", total: matching.length, count: records.length, limit: String(limit), offset: String(offset), records });
  };
  return { fetchFn, calls };
}
