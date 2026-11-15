import type { Logger as DrizzleLogger } from "drizzle-orm/logger";

/**
 * Counts SQL statements through Drizzle's logger (docs/12 §4.2). Tests wrap a request in
 * `measure` and assert the count stays within budget, so an N+1 fails the build.
 */
export class QueryCounter implements DrizzleLogger {
  readonly statements: string[] = [];

  logQuery(query: string): void {
    this.statements.push(query);
  }

  get count(): number {
    return this.statements.length;
  }

  reset(): void {
    this.statements.length = 0;
  }

  async measure<T>(work: () => Promise<T>): Promise<{ result: T; count: number; statements: string[] }> {
    this.reset();
    const result = await work();
    return { result, count: this.count, statements: [...this.statements] };
  }
}
