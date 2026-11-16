import { describe, expect, it } from "vitest";
import type { EarlyAccessRequest } from "@/core/domain/earlyAccess";
import type { EarlyAccessRepo } from "@/core/ports/earlyAccessRepo";
import { DrizzleEarlyAccessRepo } from "./earlyAccessRepo";
import { InMemoryEarlyAccessRepo } from "./inMemoryEarlyAccessRepo";
import { createTestDb } from "./testing/pgliteDb";

const request = (id: string, at: string, contact: EarlyAccessRequest["contact"] = { kind: "phone", value: "+919876543210" }): EarlyAccessRequest => ({
  requestId: id,
  name: "Ravi Kumar",
  contact,
  role: "farmer",
  interests: ["call", "compare"],
  message: null,
  language: "hi",
  receivedAt: at,
});

const harnesses: Record<string, () => Promise<{ repo: EarlyAccessRepo; queries?: () => number }>> = {
  drizzle: async () => {
    const { db, counter } = await createTestDb();
    return { repo: new DrizzleEarlyAccessRepo(db), queries: () => counter.count };
  },
  "in-memory": async () => ({ repo: new InMemoryEarlyAccessRepo() }),
};

describe.each(Object.entries(harnesses))("EarlyAccessRepo contract: %s", (_name, make) => {
  it("saves a request once, however often it is saved, and reads it back as it was", async () => {
    const { repo } = await make();
    const r = request("req-aaaa-1", "2026-11-17T06:00:00.000Z", { kind: "email", value: "ravi@example.org" });
    await repo.save(r, "sender-1");
    await repo.save({ ...r, name: "Changed" }, "sender-1");
    expect(await repo.pending(10, 5)).toEqual([r]);
  });

  it("counts a sender's requests since a time, and nobody else's", async () => {
    const { repo } = await make();
    await repo.save(request("req-aaaa-1", "2026-11-17T05:00:00.000Z"), "sender-1");
    await repo.save(request("req-aaaa-2", "2026-11-17T06:10:00.000Z"), "sender-1");
    await repo.save(request("req-aaaa-3", "2026-11-17T06:20:00.000Z"), "sender-2");
    expect(await repo.countSince("sender-1", "2026-11-17T06:00:00.000Z")).toBe(1);
    expect(await repo.countSince("sender-3", "2026-11-17T06:00:00.000Z")).toBe(0);
  });

  it("lists undelivered requests oldest first, and drops delivered and given-up ones", async () => {
    const { repo } = await make();
    await repo.save(request("req-bbbb-2", "2026-11-17T06:20:00.000Z"), "s");
    await repo.save(request("req-bbbb-1", "2026-11-17T06:10:00.000Z"), "s");
    await repo.save(request("req-bbbb-3", "2026-11-17T06:30:00.000Z"), "s");
    expect((await repo.pending(2, 3)).map((r) => r.requestId)).toEqual(["req-bbbb-1", "req-bbbb-2"]);

    await repo.markDelivered(["req-bbbb-1"], "2026-11-17T06:40:00.000Z");
    for (let i = 0; i < 3; i++) await repo.markFailed(["req-bbbb-2"]);
    expect((await repo.pending(10, 3)).map((r) => r.requestId)).toEqual(["req-bbbb-3"]);
  });

  it("marks many requests in one statement", async () => {
    const { repo, queries } = await make();
    for (const i of [1, 2, 3]) await repo.save(request(`req-cccc-${i}`, `2026-11-17T06:0${i}:00.000Z`), "s");
    const before = queries?.() ?? 0;
    await repo.markDelivered(["req-cccc-1", "req-cccc-2", "req-cccc-3"], "2026-11-17T07:00:00.000Z");
    if (queries) expect(queries() - before).toBe(1);
    expect(await repo.pending(10, 5)).toEqual([]);
  });
});
