import type { AgentCallRepo, CallRecord, CallWithTools, ToolCallLog } from "@/core/ports/agentCallRepo";
import type { Caller, CallerDirectory } from "@/core/ports/callerDirectory";
import type { ConfirmationRepo, PendingConfirmation, UseResult } from "@/core/ports/confirmationRepo";
import type { Farmer, FarmerRepo, FarmerWrite } from "@/core/ports/farmerRepo";
import type { PhoneConfirmation, PhoneConfirmationRepo, WebRegistration } from "@/core/ports/phoneConfirmationRepo";
import type { SealedPhone } from "@/core/ports/phoneVault";
import type { Snapshottable } from "./inMemoryUnitOfWork";
import type { InMemoryBuyerRepo, InMemoryPartnerRepo } from "./inMemoryStaffRepos";

/** In-memory fakes for B3's stores; each passes the same contract test as its Drizzle store. */

function snapshotOf<T>(get: () => T, set: (v: T) => void): () => void {
  const copy = structuredClone(get());
  return () => set(copy);
}

export class InMemoryFarmerRepo implements FarmerRepo, Snapshottable {
  private rows = new Map<string, Farmer>();

  snapshot = () => snapshotOf(() => this.rows, (v) => (this.rows = v));

  async byPhoneHash(phoneHash: string): Promise<Farmer | null> {
    const f = this.rows.get(phoneHash);
    return f ? structuredClone(f) : null;
  }

  async upsert(w: FarmerWrite): Promise<Farmer> {
    const existing = this.rows.get(w.phone.hash);
    const { phone: _phone, ...fields } = w;
    const farmer: Farmer = existing
      ? { ...existing, villageId: w.villageId, cropIds: [...w.cropIds], nameSpoken: w.nameSpoken ?? existing.nameSpoken, verifiedVia: w.verifiedVia }
      : structuredClone(fields);
    this.rows.set(w.phone.hash, farmer);
    return structuredClone(farmer);
  }
}

export class InMemoryCallerDirectory implements CallerDirectory {
  constructor(
    private readonly farmers: InMemoryFarmerRepo,
    private readonly buyers: InMemoryBuyerRepo,
    private readonly partners: InMemoryPartnerRepo,
  ) {}

  async byPhoneHash(phoneHash: string): Promise<Caller> {
    const farmer = await this.farmers.byPhoneHash(phoneHash);
    if (farmer) return { kind: "farmer", farmer };
    const b = this.buyers.heldBy(phoneHash);
    if (b) return { kind: "buyer", buyer: { id: b.id, userId: b.userId, businessName: b.businessName, status: b.status, available: b.available, cropIds: b.cropIds } };
    const p = this.partners.heldBy(phoneHash);
    if (p) return { kind: "partner", partner: { id: p.id, name: p.name, status: p.status } };
    return { kind: "unknown" };
  }
}

export class InMemoryConfirmationRepo implements ConfirmationRepo, Snapshottable {
  private rows = new Map<string, PendingConfirmation & { usedAt: string | null }>();

  snapshot = () => snapshotOf(() => this.rows, (v) => (this.rows = v));

  async create(c: PendingConfirmation): Promise<void> {
    if (this.rows.has(c.token)) throw new Error("duplicate token");
    this.rows.set(c.token, { ...structuredClone(c), usedAt: null });
  }

  async use(token: string, actorId: string, now: string): Promise<UseResult> {
    const row = this.rows.get(token);
    if (!row || row.actorId !== actorId) return { status: "unknown" };
    if (row.usedAt) return { status: "used", payload: structuredClone(row.payload) };
    if (row.expiresAt <= now) return { status: "expired" };
    row.usedAt = now;
    return { status: "fresh", payload: structuredClone(row.payload) };
  }
}

type PhoneRow = Omit<PhoneConfirmation, "status"> & { status: "calling" | "confirmed" | "failed" };

export class InMemoryPhoneConfirmationRepo implements PhoneConfirmationRepo, Snapshottable {
  private rows = new Map<string, PhoneRow>();

  snapshot = () => snapshotOf(() => this.rows, (v) => (this.rows = v));

  async create(row: { id: string; phone: SealedPhone; registration: WebRegistration; expiresAt: string; createdAt: string }): Promise<void> {
    this.rows.set(row.id, {
      id: row.id,
      phoneHash: row.phone.hash,
      phoneCiphertext: row.phone.ciphertext,
      registration: structuredClone(row.registration),
      attemptId: null,
      status: "calling",
      farmerId: null,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
    });
  }

  async byId(id: string, now: string): Promise<PhoneConfirmation | null> {
    const r = this.rows.get(id);
    if (!r) return null;
    return { ...structuredClone(r), status: r.status === "calling" && r.expiresAt <= now ? "expired" : r.status };
  }

  async countSince(phoneHash: string, since: string): Promise<number> {
    return [...this.rows.values()].filter((r) => r.phoneHash === phoneHash && r.createdAt >= since).length;
  }

  async setAttempt(id: string, attemptId: string): Promise<void> {
    const r = this.rows.get(id);
    if (r) r.attemptId = attemptId;
  }

  async fail(id: string): Promise<void> {
    const r = this.rows.get(id);
    if (r?.status === "calling") r.status = "failed";
  }

  async failAttempt(attemptId: string): Promise<void> {
    for (const r of this.rows.values()) if (r.attemptId === attemptId && r.status === "calling") r.status = "failed";
  }

  async confirm(id: string, farmerId: string, now: string): Promise<boolean> {
    const r = this.rows.get(id);
    if (!r || r.status !== "calling" || r.expiresAt <= now) return false;
    r.status = "confirmed";
    r.farmerId = farmerId;
    return true;
  }
}

export class InMemoryAgentCallRepo implements AgentCallRepo {
  tools: ToolCallLog[] = [];
  calls: CallRecord[] = [];

  async logTool(e: ToolCallLog): Promise<void> {
    if (!this.tools.some((t) => t.id === e.id)) this.tools.push(structuredClone(e));
  }

  async saysFor(interactionId: string): Promise<string[]> {
    return this.tools
      .filter((t) => t.interactionId === interactionId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((t) => t.reply.say);
  }

  async saveCall(c: CallRecord): Promise<boolean> {
    if (this.calls.some((x) => x.interactionId === c.interactionId)) return false;
    this.calls.push(structuredClone(c));
    return true;
  }

  async list(limit: number, before: string | null): Promise<CallWithTools[]> {
    return this.calls
      .filter((c) => !before || c.startedAt < before)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, limit)
      .map((c) => ({
        ...structuredClone(c),
        tools: this.tools
          .filter((t) => t.interactionId === c.interactionId)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          .map(({ tool, request, reply, ms, createdAt }) => structuredClone({ tool, request, reply, ms, createdAt })),
      }));
  }

  async purge(before: string): Promise<number> {
    const n = this.calls.filter((c) => c.startedAt < before).length;
    this.calls = this.calls.filter((c) => c.startedAt >= before);
    this.tools = this.tools.filter((t) => t.createdAt >= before);
    return n;
  }
}
