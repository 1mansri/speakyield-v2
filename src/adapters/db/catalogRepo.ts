import { max } from "drizzle-orm";
import type { CropCatalog, CropTile } from "@/core/ports/cropCatalog";
import type { HealthProbe } from "@/core/ports/healthProbe";
import { crops, prices } from "./schema";
import type { Db } from "./types";

export class DrizzleCropCatalog implements CropCatalog {
  constructor(private readonly db: Db) {}

  async list(): Promise<CropTile[]> {
    return this.db.select({ slug: crops.slug, nameHi: crops.nameHi }).from(crops).orderBy(crops.id);
  }
}

export class DrizzleHealthProbe implements HealthProbe {
  constructor(private readonly db: Db) {}

  async newestPriceDate() {
    const [row] = await this.db.select({ newest: max(prices.priceDate) }).from(prices);
    return row?.newest ?? null;
  }
}
