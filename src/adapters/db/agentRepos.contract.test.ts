import { describe, expect, it } from "vitest";
import type { AgentCallRepo, CallRecord, ToolCallLog } from "@/core/ports/agentCallRepo";
import type { CallerDirectory } from "@/core/ports/callerDirectory";
import type { ConfirmationRepo } from "@/core/ports/confirmationRepo";
import type { FarmerRepo, FarmerWrite } from "@/core/ports/farmerRepo";
import type { PhoneConfirmationRepo } from "@/core/ports/phoneConfirmationRepo";
import type { BuyerRepo, PartnerRepo } from "@/core/ports/staffRepos";
import { DrizzleAgentCallRepo } from "./agentCallRepo";
import { DrizzleConfirmationRepo, DrizzlePhoneConfirmationRepo } from "./confirmationRepos";
import { DrizzleCallerDirectory, DrizzleFarmerRepo } from "./farmerRepo";
import { InMemoryAgentCallRepo, InMemoryCallerDirectory, InMemoryConfirmationRepo, InMemoryFarmerRepo, InMemoryPhoneConfirmationRepo } from "./inMemoryAgentRepos";
import { InMemoryBuyerRepo, InMemoryPartnerRepo } from "./inMemoryStaffRepos";
import { DrizzleBuyerRepo, DrizzlePartnerRepo } from "./staffRepos";
import { createTestDb } from "./testing/pgliteDb";
import { insertTestReference } from "./testing/referenceFixture";

type Ref = Awaited<ReturnType<typeof insertTestReference>>;
type Harness = {
  farmers: FarmerRepo;
  callers: CallerDirectory;
  buyers: BuyerRepo;
  partners: PartnerRepo;
  confirmations: ConfirmationRepo;
  phones: PhoneConfirmationRepo;
  calls: AgentCallRepo;
  ref: Ref;
  queries?: () => number;
};

const harnesses: Record<string, () => Promise<Harness>> = {
  drizzle: async () => {
    const { db, counter } = await createTestDb();
    const ref = await insertTestReference(db);
    return {
      farmers: new DrizzleFarmerRepo(db),
      callers: new DrizzleCallerDirectory(db),
      buyers: new DrizzleBuyerRepo(db),
      partners: new DrizzlePartnerRepo(db),
      confirmations: new DrizzleConfirmationRepo(db),
      phones: new DrizzlePhoneConfirmationRepo(db),
      calls: new DrizzleAgentCallRepo(db),
      ref,
      queries: () => counter.count,
    };
  },
  "in-memory": async () => {
    const farmers = new InMemoryFarmerRepo();
    const buyers = new InMemoryBuyerRepo();
    const partners = new InMemoryPartnerRepo();
    return {
      farmers,
      callers: new InMemoryCallerDirectory(farmers, buyers, partners),
      buyers,
      partners,
      confirmations: new InMemoryConfirmationRepo(),
      phones: new InMemoryPhoneConfirmationRepo(),
      calls: new InMemoryAgentCallRepo(),
      ref: { cropA: 1, cropB: 2, near: 1, far: 2, haat: 3, village: 1, otherVillage: 2 },
    };
  },
};

const NOW = "2026-11-21T06:00:00.000Z";
const LATER = "2026-11-21T06:10:00.000Z";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const farmer = (ref: Ref, change: Partial<FarmerWrite> = {}): FarmerWrite => ({
  id: id(1),
  phone: { ciphertext: "cf1", hash: "hf1" },
  villageId: ref.village,
  cropIds: [ref.cropA],
  nameSpoken: "रामू",
  createdVia: "call",
  verifiedVia: "caller_id",
  createdAt: NOW,
  ...change,
});

describe.each(Object.entries(harnesses))("agent stores contract: %s", (_name, make) => {
  it("registers a farmer by number, and updates the same farmer when the number comes again", async () => {
    const h = await make();
    const first = await h.farmers.upsert(farmer(h.ref));
    expect(first).toEqual({ id: id(1), villageId: h.ref.village, cropIds: [h.ref.cropA], nameSpoken: "रामू", createdVia: "call", verifiedVia: "caller_id", createdAt: NOW });
    const again = await h.farmers.upsert(farmer(h.ref, { id: id(2), villageId: h.ref.otherVillage, cropIds: [h.ref.cropA, h.ref.cropB], nameSpoken: null, verifiedVia: "agent_call", createdAt: LATER }));
    expect(again).toEqual({ ...first, villageId: h.ref.otherVillage, cropIds: [h.ref.cropA, h.ref.cropB], verifiedVia: "agent_call" });
    expect(await h.farmers.byPhoneHash("hf1")).toEqual(again);
    expect(await h.farmers.byPhoneHash("nobody")).toBeNull();
  });

  it("finds who holds a number across farmers, buyers and partners, in one statement", async () => {
    const h = await make();
    await h.farmers.upsert(farmer(h.ref));
    await h.buyers.save({ id: id(10), userId: "user_b", businessName: "Traders", town: "Town", phone: { ciphertext: "cb", hash: "hb" }, cropIds: [h.ref.cropA], gstin: null, receivingMarketId: h.ref.near, createdAt: NOW });
    await h.partners.save({ id: id(20), userId: "user_p", name: "Driver", phone: { ciphertext: "cp", hash: "hp" }, vehicle: "pickup", capacityKg: 500, serviceVillageIds: [h.ref.village], createdAt: NOW });

    const before = h.queries?.() ?? 0;
    const asFarmer = await h.callers.byPhoneHash("hf1");
    if (h.queries) expect(h.queries() - before).toBe(1);
    expect(asFarmer).toMatchObject({ kind: "farmer", farmer: { id: id(1), villageId: h.ref.village, cropIds: [h.ref.cropA], nameSpoken: "रामू" } });
    expect(await h.callers.byPhoneHash("hb")).toEqual({ kind: "buyer", buyer: { id: id(10), userId: "user_b", businessName: "Traders", status: "pending", available: false, cropIds: [h.ref.cropA] } });
    expect(await h.callers.byPhoneHash("hp")).toEqual({ kind: "partner", partner: { id: id(20), name: "Driver", status: "pending" } });
    expect(await h.callers.byPhoneHash("nobody")).toEqual({ kind: "unknown" });
  });

  it("uses a read-back token once, only for its actor and before it runs out", async () => {
    const h = await make();
    const make1 = (token: string) => h.confirmations.create({ token, kind: "offer_change", actorKind: "buyer", actorId: id(10), payload: { price: 1 }, expiresAt: "2026-11-21T06:05:00.000Z" });
    await make1("t1");
    expect(await h.confirmations.use("t1", id(11), NOW)).toEqual({ status: "unknown" });
    expect(await h.confirmations.use("t1", id(10), NOW)).toEqual({ status: "fresh", payload: { price: 1 } });
    expect(await h.confirmations.use("t1", id(10), NOW)).toEqual({ status: "used", payload: { price: 1 } });
    await make1("t2");
    expect(await h.confirmations.use("t2", id(10), LATER)).toEqual({ status: "expired" });
    expect(await h.confirmations.use("nope", id(10), NOW)).toEqual({ status: "unknown" });
  });

  it("tracks a website farmer's confirmation call: calling, then confirmed once, or failed, or expired", async () => {
    const h = await make();
    const farmerRow = await h.farmers.upsert(farmer(h.ref));
    const row = (n: number, hash = "hw") => ({ id: id(n), phone: { ciphertext: "cw", hash }, registration: { villageId: h.ref.village, cropIds: [h.ref.cropA], noticeVersion: "v" }, expiresAt: "2026-11-21T06:05:00.000Z", createdAt: NOW });
    await h.phones.create(row(30));
    await h.phones.setAttempt(id(30), "attempt-30");
    const { phone: _phone, ...stored } = row(30);
    expect(await h.phones.byId(id(30), NOW)).toEqual({ ...stored, phoneHash: "hw", phoneCiphertext: "cw", attemptId: "attempt-30", status: "calling", farmerId: null });
    expect((await h.phones.byId(id(30), LATER))?.status).toBe("expired");
    expect(await h.phones.confirm(id(30), farmerRow.id, LATER)).toBe(false);
    expect(await h.phones.confirm(id(30), farmerRow.id, NOW)).toBe(true);
    expect(await h.phones.confirm(id(30), farmerRow.id, NOW)).toBe(false);
    expect(await h.phones.byId(id(30), LATER)).toMatchObject({ status: "confirmed", farmerId: farmerRow.id });

    await h.phones.create(row(31));
    await h.phones.setAttempt(id(31), "attempt-31");
    await h.phones.failAttempt("attempt-31");
    expect((await h.phones.byId(id(31), NOW))?.status).toBe("failed");
    await h.phones.create(row(32));
    await h.phones.fail(id(32));
    expect((await h.phones.byId(id(32), NOW))?.status).toBe("failed");

    expect(await h.phones.countSince("hw", NOW)).toBe(3);
    expect(await h.phones.countSince("hw", LATER)).toBe(0);
    expect(await h.phones.byId(id(99), NOW)).toBeNull();
  });

  it("keeps tool replies and calls, lists them newest first with their tools, and purges old ones", async () => {
    const h = await make();
    const tool = (n: number, interactionId: string, say: string, at: string): ToolCallLog => ({ id: id(n), interactionId, tool: "get_price", request: { crop: "आलू" }, reply: { ok: true, say, data: {} }, ms: 40, createdAt: at });
    const call = (n: number, interactionId: string, at: string): CallRecord => ({
      id: id(n),
      interactionId,
      direction: "inbound",
      role: "farmer",
      actorId: null,
      startedAt: at,
      durationS: 61,
      transcript: [{ role: "agent", text: "नमस्ते" }],
      numberCheck: "ok",
      mismatches: [],
    });
    await h.calls.logTool(tool(40, "i-1", "पहला", "2026-11-20T05:00:01.000Z"));
    await h.calls.logTool(tool(41, "i-1", "दूसरा", "2026-11-20T05:00:02.000Z"));
    await h.calls.logTool(tool(41, "i-1", "दूसरा", "2026-11-20T05:00:02.000Z"));
    await h.calls.logTool(tool(42, "i-2", "नया", NOW));
    expect(await h.calls.saysFor("i-1")).toEqual(["पहला", "दूसरा"]);

    expect(await h.calls.saveCall(call(50, "i-1", "2026-11-20T05:00:00.000Z"))).toBe(true);
    expect(await h.calls.saveCall(call(51, "i-1", "2026-11-20T05:00:00.000Z"))).toBe(false);
    expect(await h.calls.saveCall(call(52, "i-2", NOW))).toBe(true);

    const before = h.queries?.() ?? 0;
    const listed = await h.calls.list(10, null);
    if (h.queries) expect(h.queries() - before).toBe(1);
    expect(listed.map((c) => [c.interactionId, c.tools.map((t) => t.reply.say)])).toEqual([
      ["i-2", ["नया"]],
      ["i-1", ["पहला", "दूसरा"]],
    ]);
    expect((await h.calls.list(10, NOW)).map((c) => c.interactionId)).toEqual(["i-1"]);

    expect(await h.calls.purge("2026-11-21T00:00:00.000Z")).toBe(1);
    expect(await h.calls.saysFor("i-1")).toEqual([]);
    expect((await h.calls.list(10, null)).map((c) => c.interactionId)).toEqual(["i-2"]);
  });
});
