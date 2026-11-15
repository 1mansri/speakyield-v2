import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CropLexicon } from "@/core/ports/cropLexicon";
import { CachedCropLexicon, DrizzleCropLexicon } from "./cropLexiconRepo";
import { InMemoryCropLexicon } from "./inMemoryCropLexicon";
import { cropAliases } from "./schema";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";

type Harness = { lexicon: CropLexicon; close?: () => Promise<void> };

const harnesses: Record<string, () => Promise<Harness>> = {
  drizzle: async () => {
    const { db, close } = await createTestDb();
    const ids = await insertTestReference(db);
    await db.insert(cropAliases).values([
      { cropId: ids.cropA, alias: "अ-नाम", script: "devanagari" },
      { cropId: ids.cropA, alias: "crop a", script: "latin" },
      { cropId: ids.cropA, alias: "फ़सल अ", script: "devanagari" },
    ]);
    return { lexicon: new DrizzleCropLexicon(db), close };
  },
  "in-memory": async () => ({
    lexicon: new InMemoryCropLexicon([
      { cropSlug: "crop-a", alias: "अ-नाम" },
      { cropSlug: "crop-a", alias: "crop a" },
      { cropSlug: "crop-a", alias: "फ़सल अ" },
      { cropSlug: "crop-a", alias: "फ़सल अ" },
      { cropSlug: "crop-b", alias: "फ़सल ब" },
    ]),
  }),
};

for (const [name, make] of Object.entries(harnesses)) {
  describe(`crop lexicon contract: ${name}`, () => {
    let h: Harness;
    beforeAll(async () => {
      h = await make();
    });
    afterAll(async () => h.close?.());

    it("lists every alias and each crop's own name once, by crop", async () => {
      expect(await h.lexicon.entries()).toEqual([
        { cropSlug: "crop-a", alias: "crop a" },
        { cropSlug: "crop-a", alias: "अ-नाम" },
        { cropSlug: "crop-a", alias: "फ़सल अ" },
        { cropSlug: "crop-b", alias: "फ़सल ब" },
      ]);
    });
  });
}

describe("CachedCropLexicon", () => {
  it("reads once within the time limit, again after it, and retries after a failure", async () => {
    let now = 0;
    const inner = new InMemoryCropLexicon([{ cropSlug: "x", alias: "y" }]);
    const cached = new CachedCropLexicon(inner, 1_000, () => now);
    await cached.entries();
    now = 999;
    await cached.entries();
    expect(inner.calls).toBe(1);
    now = 1_000;
    await cached.entries();
    expect(inner.calls).toBe(2);

    let fail = true;
    const flaky = new CachedCropLexicon({ entries: async () => (fail ? Promise.reject(new Error("down")) : []) }, 1_000, () => now);
    await expect(flaky.entries()).rejects.toThrow("down");
    fail = false;
    await expect(flaky.entries()).resolves.toEqual([]);
  });
});
