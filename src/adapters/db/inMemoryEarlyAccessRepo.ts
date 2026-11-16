import type { EarlyAccessRequest } from "@/core/domain/earlyAccess";
import type { EarlyAccessRepo } from "@/core/ports/earlyAccessRepo";

type Row = { request: EarlyAccessRequest; attempts: number; deliveredAt: string | null };

/** The early-access outbox in memory; passes the same contract test as the Drizzle repo. */
export class InMemoryEarlyAccessRepo implements EarlyAccessRepo {
  readonly rows = new Map<string, Row>();

  async save(request: EarlyAccessRequest): Promise<void> {
    if (!this.rows.has(request.requestId)) this.rows.set(request.requestId, { request: structuredClone(request), attempts: 0, deliveredAt: null });
  }

  async pending(limit: number, maxAttempts: number): Promise<EarlyAccessRequest[]> {
    return [...this.rows.values()]
      .filter((r) => r.deliveredAt === null && r.attempts < maxAttempts)
      .sort((a, b) => a.request.receivedAt.localeCompare(b.request.receivedAt))
      .slice(0, limit)
      .map((r) => structuredClone(r.request));
  }

  async markDelivered(requestIds: string[], at: string): Promise<void> {
    for (const id of requestIds) {
      const row = this.rows.get(id);
      if (row) row.deliveredAt = at;
    }
  }

  async markFailed(requestIds: string[]): Promise<void> {
    for (const id of requestIds) {
      const row = this.rows.get(id);
      if (row) row.attempts += 1;
    }
  }
}
