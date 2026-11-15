import { sql } from "drizzle-orm";
import { z } from "zod";
import type { FeedReference, FeedReferenceRepo } from "@/core/ports/feedReferenceRepo";
import { rowsOf } from "./rows";
import type { Db } from "./types";

const resultSchema = z.object({
  crops: z.array(z.object({ id: z.number(), agmarknetName: z.string() })),
  markets: z.array(z.object({ id: z.number(), district: z.string(), agmarknetMarket: z.string() })),
});

export class DrizzleFeedReferenceRepo implements FeedReferenceRepo {
  constructor(private readonly db: Db) {}

  /** Crops and feed-listed markets in one statement. */
  async feedReference(): Promise<FeedReference> {
    const result = await this.db.execute(sql`
      select
        (select coalesce(json_agg(json_build_object('id', c.id, 'agmarknetName', c.agmarknet_name) order by c.id), '[]'::json)
           from crops c) as crops,
        (select coalesce(json_agg(json_build_object('id', m.id, 'district', m.district, 'agmarknetMarket', m.agmarknet_market) order by m.id), '[]'::json)
           from markets m where m.agmarknet_market is not null) as markets
    `);
    return resultSchema.parse(rowsOf(result)[0]);
  }
}
