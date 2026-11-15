/** `db.execute` returns `{ rows }` on both node-postgres and PGlite; this reads it safely. */
export function rowsOf(result: unknown): unknown[] {
  if (result && typeof result === "object" && "rows" in result && Array.isArray(result.rows)) return result.rows;
  throw new Error("Unexpected database result shape");
}
