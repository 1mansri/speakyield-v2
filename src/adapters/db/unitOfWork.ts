import type { UnitOfWork } from "@/core/ports/unitOfWork";
import type { Db } from "./types";

/** Runs the work in one Postgres transaction; repositories are bound to that transaction. */
export class DrizzleUnitOfWork<R> implements UnitOfWork<R> {
  constructor(
    private readonly db: Db,
    private readonly bindRepos: (tx: Db) => R,
  ) {}

  run<T>(work: (repos: R) => Promise<T>): Promise<T> {
    return this.db.transaction((tx) => work(this.bindRepos(tx)));
  }
}
