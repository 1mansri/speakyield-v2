import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TtsCacheRepo } from "@/core/ports/ttsCacheRepo";
import { createTestDb } from "./testing/pgliteDb";
import { DrizzleTtsCacheRepo, InMemoryTtsCacheRepo } from "./ttsCacheRepo";

type Harness = { repo: TtsCacheRepo; close?: () => Promise<void> };

const harnesses: Record<string, () => Promise<Harness>> = {
  drizzle: async () => {
    const { db, close } = await createTestDb();
    return { repo: new DrizzleTtsCacheRepo(db), close };
  },
  "in-memory": async () => ({ repo: new InMemoryTtsCacheRepo() }),
};

const entry = { hash: "h1", mime: "audio/aac", url: "https://x/h1.aac", text: "नमस्ते", voice: "v1" };

for (const [name, make] of Object.entries(harnesses)) {
  describe(`tts cache contract: ${name}`, () => {
    let h: Harness;
    beforeAll(async () => {
      h = await make();
    });
    afterAll(async () => h.close?.());

    it("finds nothing for an unknown hash, and the address after saving", async () => {
      expect(await h.repo.find("h1")).toBeNull();
      await h.repo.save(entry);
      expect(await h.repo.find("h1")).toBe("https://x/h1.aac");
    });

    it("keeps the first address when the same hash is saved again", async () => {
      await h.repo.save({ ...entry, url: "https://x/other.aac" });
      expect(await h.repo.find("h1")).toBe("https://x/h1.aac");
    });
  });
}
