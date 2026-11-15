import type { IsoDate } from "@/core/domain/dates";
import type { CropCatalog, CropTile } from "@/core/ports/cropCatalog";
import type { HealthProbe } from "@/core/ports/healthProbe";

/** In-memory fakes for the crop list and the health probe; same contract tests as the Drizzle ones. */

export class InMemoryCropCatalog implements CropCatalog {
  /** Crops in reference order. */
  constructor(readonly crops: CropTile[] = []) {}

  async list(): Promise<CropTile[]> {
    return this.crops.map((c) => ({ ...c }));
  }
}

export class InMemoryHealthProbe implements HealthProbe {
  readonly priceDates: IsoDate[] = [];
  /** Set to make the probe fail as an unreachable database would. */
  unreachable = false;

  async newestPriceDate(): Promise<IsoDate | null> {
    if (this.unreachable) throw new Error("database unreachable");
    return this.priceDates.reduce<IsoDate | null>((newest, d) => (newest === null || d > newest ? d : newest), null);
  }
}
