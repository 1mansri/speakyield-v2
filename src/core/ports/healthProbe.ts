import type { IsoDate } from "../domain/dates";

export interface HealthProbe {
  /** One statement; throws if the database cannot be reached. */
  newestPriceDate(): Promise<IsoDate | null>;
}
