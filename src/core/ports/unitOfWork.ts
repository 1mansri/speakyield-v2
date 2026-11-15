/**
 * One use case, one database transaction (docs/12 §4.3, D24).
 * `R` is the set of repositories the use case needs inside the transaction.
 * No vendor call may happen inside `work`.
 */
export interface UnitOfWork<R> {
  run<T>(work: (repos: R) => Promise<T>): Promise<T>;
}
