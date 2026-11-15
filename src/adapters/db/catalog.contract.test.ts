import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { IsoDate } from "@/core/domain/dates";
import type { CropCatalog } from "@/core/ports/cropCatalog";
import type { HealthProbe } from "@/core/ports/healthProbe";
import { DrizzleCropCatalog, DrizzleHealthProbe } from "./catalogRepo";
import { InMemoryCropCatalog, InMemoryHealthProbe } from "./inMemoryCatalog";
import { prices } from "./schema";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";

type Harness = {
  catalog: CropCatalog;
  probe: HealthProbe;
  addPrice(date: IsoDate): Promise<void>;
  close?: () => Promise<void>;
};

const harnesses: Record<string, () => Promise<Harness>> = {
  drizzle: async () => {
    const { db, close } = await createTestDb();
    const ids = await insertTestReference(db);
    return {
      catalog: new DrizzleCropCatalog(db),
      probe: new DrizzleHealthProbe(db),
      addPrice: async (date) => {
        await db.insert(prices).values({
          cropId: ids.cropA,
          marketId: ids.near,
          priceDate: date,
          minPaisePerQtl: 100_000,
          maxPaisePerQtl: 100_000,
          modalPaisePerQtl: 100_000,
          source: "agmarknet",
          sourceRef: "test",
          fetchedAt: new Date(),
        });
      },
      close,
    };
  },
  "in-memory": async () => {
    const probe = new InMemoryHealthProbe();
    return {
      catalog: new InMemoryCropCatalog([
        { slug: "crop-a", nameHi: "फ़सल अ" },
        { slug: "crop-b", nameHi: "फ़सल ब" },
      ]),
      probe,
      addPrice: async (date) => {
        probe.priceDates.push(date);
      },
    };
  },
};

for (const [name, make] of Object.entries(harnesses)) {
  describe(`crop catalog and health probe contract: ${name}`, () => {
    let h: Harness;
    beforeAll(async () => {
      h = await make();
    });
    afterAll(async () => h.close?.());

    it("lists every crop's slug and Hindi name, in reference order", async () => {
      expect(await h.catalog.list()).toEqual([
        { slug: "crop-a", nameHi: "फ़सल अ" },
        { slug: "crop-b", nameHi: "फ़सल ब" },
      ]);
    });

    it("reports no newest price date when there are no prices", async () => {
      expect(await h.probe.newestPriceDate()).toBeNull();
    });

    it("reports the newest price date there is", async () => {
      await h.addPrice("2026-11-13");
      await h.addPrice("2026-11-15");
      await h.addPrice("2026-11-14");
      expect(await h.probe.newestPriceDate()).toBe("2026-11-15");
    });
  });
}
