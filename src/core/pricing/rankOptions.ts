import { netInHand, type NetBreakdown, type NetInput } from "./netInHand";

export interface MarketOptionInput<M> extends NetInput {
  market: M;
}

export type RankedOption<M> = { market: M; roadKm: number } & NetBreakdown;

/** Options sorted by money in hand, highest first; ties go to the nearer market. */
export function rankOptions<M>(options: MarketOptionInput<M>[]): RankedOption<M>[] {
  return options
    .map((o) => ({ market: o.market, roadKm: o.roadKm, ...netInHand(o) }))
    .sort((a, b) => b.netPaise - a.netPaise || a.roadKm - b.roadKm);
}
