import { max } from "drizzle-orm";
import type { HealthProbe } from "@/core/ports/healthProbe";
import { crops, prices } from "./schema";
import type { Db } from "./types";

export type CropTile = { slug: string; nameHi: string };

/** The crops a farmer can tap, in reference order. One statement. */
export async function listCrops(db: Db): Promise<CropTile[]> {
  return db.select({ slug: crops.slug, nameHi: crops.nameHi }).from(crops).orderBy(crops.id);
}

export class DrizzleHealthProbe implements HealthProbe {
  constructor(private readonly db: Db) {}

  async newestPriceDate() {
    const [row] = await this.db.select({ newest: max(prices.priceDate) }).from(prices);
    return row?.newest ?? null;
  }
}
