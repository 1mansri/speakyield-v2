/** How our crops and markets are named in the mandi feed (from the reference data). */
export interface FeedReference {
  crops: { id: number; agmarknetName: string }[];
  markets: { id: number; district: string; agmarknetMarket: string }[];
}

export interface FeedReferenceRepo {
  /** One statement: crops and feed-listed markets. */
  feedReference(): Promise<FeedReference>;
}
