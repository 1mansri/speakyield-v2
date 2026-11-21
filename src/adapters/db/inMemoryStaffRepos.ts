import type { StaffStatus } from "@/core/domain/staff";
import type { ConsentRecord, ConsentRepo } from "@/core/ports/consentRepo";
import type { SealedPhone } from "@/core/ports/phoneVault";
import type { ProfileChoiceLists, ProfileChoicesRepo } from "@/core/ports/profileChoicesRepo";
import { PhoneTakenError, type BuyerRepo, type BuyerWrite, type PartnerRepo, type PartnerWrite, type StaffRepo, type StoredBuyer, type StoredPartner } from "@/core/ports/staffRepos";
import type { Snapshottable } from "./inMemoryUnitOfWork";

/** In-memory fakes for B1's stores; they pass the same contract tests as the Drizzle ones. */

type Base = { id: string; userId: string; status: StaffStatus; createdAt: string };
type Row<S> = { stored: S; phoneHash: string };

class InMemoryStaffStore<S extends Base, W extends { id: string; userId: string; createdAt: string; phone: SealedPhone; status?: "pending" }>
  implements StaffRepo<S, W>, Snapshottable
{
  protected rows = new Map<string, Row<S>>();

  constructor(private readonly toStored: (w: W, status: StaffStatus, existing: S | undefined) => S) {}

  snapshot(): () => void {
    const copy = new Map([...this.rows].map(([k, v]) => [k, structuredClone(v)]));
    return () => {
      this.rows = copy;
    };
  }

  async byUser(userId: string): Promise<S | null> {
    const row = this.rows.get(userId);
    return row ? structuredClone(row.stored) : null;
  }

  /** For the caller-directory fake: who holds this number. */
  heldBy(phoneHash: string): S | null {
    const row = [...this.rows.values()].find((r) => r.phoneHash === phoneHash);
    return row ? structuredClone(row.stored) : null;
  }

  async userIdForPhone(phoneHash: string): Promise<string | null> {
    return [...this.rows.values()].find((r) => r.phoneHash === phoneHash)?.stored.userId ?? null;
  }

  async save(w: W): Promise<S> {
    const clash = [...this.rows.values()].find((r) => r.phoneHash === w.phone.hash && r.stored.userId !== w.userId);
    if (clash) throw new PhoneTakenError();
    const existing = this.rows.get(w.userId)?.stored;
    const next = this.toStored(w, w.status ?? existing?.status ?? "pending", existing);
    const stored = existing ? { ...next, id: existing.id, createdAt: existing.createdAt } : next;
    this.rows.set(w.userId, { stored, phoneHash: w.phone.hash });
    return structuredClone(stored);
  }

  async listByStatus(status: StaffStatus, limit: number): Promise<S[]> {
    return [...this.rows.values()]
      .map((r) => r.stored)
      .filter((s) => s.status === status)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(0, limit)
      .map((s) => structuredClone(s));
  }

  async setStatus(id: string, status: StaffStatus): Promise<S | null> {
    const row = [...this.rows.values()].find((r) => r.stored.id === id);
    if (!row) return null;
    row.stored = { ...row.stored, status };
    return structuredClone(row.stored);
  }
}

export class InMemoryBuyerRepo extends InMemoryStaffStore<StoredBuyer, BuyerWrite> implements BuyerRepo {
  constructor() {
    super(({ phone, status: _ignored, ...w }, status, existing) => ({ ...w, phoneCiphertext: phone.ciphertext, status, available: existing?.available ?? false }));
  }

  async setAvailability(userId: string, available: boolean): Promise<boolean> {
    const row = this.rows.get(userId);
    if (!row) return false;
    row.stored = { ...row.stored, available };
    return true;
  }

  /** For the offer fake: a buyer by id, as the offers table joins it. */
  byId(id: string): StoredBuyer | null {
    return [...this.rows.values()].find((r) => r.stored.id === id)?.stored ?? null;
  }
}

export class InMemoryPartnerRepo extends InMemoryStaffStore<StoredPartner, PartnerWrite> implements PartnerRepo {
  constructor() {
    super(({ phone, status: _ignored, ...w }, status) => ({ ...w, phoneCiphertext: phone.ciphertext, status }));
  }
}

export class InMemoryConsentRepo implements ConsentRepo, Snapshottable {
  records: ConsentRecord[] = [];

  snapshot(): () => void {
    const copy = [...this.records];
    return () => {
      this.records = copy;
    };
  }

  async record(c: ConsentRecord): Promise<void> {
    const seen = this.records.some((r) => r.subjectKind === c.subjectKind && r.subjectId === c.subjectId && r.noticeVersion === c.noticeVersion);
    if (!seen) this.records.push({ ...c });
  }
}

export class InMemoryProfileChoicesRepo implements ProfileChoicesRepo {
  constructor(readonly value: ProfileChoiceLists = { crops: [], markets: [], villages: [] }) {}

  async lists(): Promise<ProfileChoiceLists> {
    return structuredClone(this.value);
  }
}
