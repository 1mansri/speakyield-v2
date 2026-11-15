import { crops, marketDistances, markets, villages } from "../schema";
import type { Db } from "../types";

/**
 * Test-only reference rows. Names and numbers here are placeholders for tests and never
 * reach the real database; the real reference data is loaded by drizzle/seed.ts.
 */
export async function insertTestReference(db: Db) {
  const [crop1, crop2] = await db
    .insert(crops)
    .values([
      { slug: "crop-a", nameHi: "फ़सल अ", nameEn: "Crop A", agmarknetName: "Feed Crop A", unitDisplay: "kg" },
      { slug: "crop-b", nameHi: "फ़सल ब", nameEn: "Crop B", agmarknetName: "Feed Crop B", unitDisplay: "quintal" },
    ])
    .returning({ id: crops.id });
  const [near, far, offFeed] = await db
    .insert(markets)
    .values([
      { slug: "market-near", nameHi: "पास", spokenNameHi: "पास वाली", nameEn: "Near", agmarknetMarket: "Feed Near", district: "D1", lat: 0, lng: 0, kind: "mandi" },
      { slug: "market-far", nameHi: "दूर (ज़िला)", spokenNameHi: "दूर वाली", nameEn: "Far", agmarknetMarket: "Feed Far", district: "D2", lat: 0, lng: 0, kind: "mandi" },
      { slug: "market-haat", nameHi: "हाट", spokenNameHi: "हाट", nameEn: "Haat", district: "D1", lat: 0, lng: 0, kind: "haat" },
    ])
    .returning({ id: markets.id });
  const [village, otherVillage] = await db
    .insert(villages)
    .values([
      { slug: "village-a", nameHi: "गाँव अ", block: "B", district: "D1", lat: 0, lng: 0 },
      { slug: "village-b", nameHi: "गाँव ब", block: "B", district: "D1", lat: 0, lng: 0 },
    ])
    .returning({ id: villages.id });
  const computedAt = new Date("2026-11-15T00:00:00Z");
  await db.insert(marketDistances).values([
    { villageId: village!.id, marketId: near!.id, roadKm: 12, computedWith: "test", computedAt },
    { villageId: village!.id, marketId: far!.id, roadKm: 40, computedWith: "test", computedAt },
    { villageId: village!.id, marketId: offFeed!.id, roadKm: 3, computedWith: "test", computedAt },
  ]);
  return {
    cropA: crop1!.id,
    cropB: crop2!.id,
    near: near!.id,
    far: far!.id,
    haat: offFeed!.id,
    village: village!.id,
    otherVillage: otherVillage!.id,
  };
}
