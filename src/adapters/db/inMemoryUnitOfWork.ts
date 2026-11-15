import type { UnitOfWork } from "@/core/ports/unitOfWork";

/** A store that can take a snapshot and later restore it (used to fake a rollback). */
export interface Snapshottable {
  snapshot(): () => void;
}

/** In-memory fake: all-or-nothing by restoring snapshots when the work throws. */
export class InMemoryUnitOfWork<R> implements UnitOfWork<R> {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly repos: R,
    private readonly stores: Snapshottable[],
  ) {}

  run<T>(work: (repos: R) => Promise<T>): Promise<T> {
    // Serialise like a database serialises conflicting transactions.
    const result = this.queue.then(async () => {
      const restores = this.stores.map((s) => s.snapshot());
      try {
        return await work(this.repos);
      } catch (error) {
        restores.forEach((restore) => restore());
        throw error;
      }
    });
    this.queue = result.catch(() => undefined);
    return result;
  }
}
