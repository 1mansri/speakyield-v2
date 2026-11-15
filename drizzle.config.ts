import { defineConfig } from "drizzle-kit";

// Used for `pnpm db:generate` only (no database connection needed).
// Migrations are applied by `pnpm db:migrate` (scripts/db-migrate.ts), which reads DATABASE_URL through env.ts.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/adapters/db/schema.ts",
  out: "./drizzle/migrations",
  casing: "snake_case",
});
