import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { directConnectionString } from "../src/adapters/db/client";
import { drizzleCasing } from "../src/adapters/db/types";
import { requireEnv } from "../src/composition/env";

/** `pnpm db:migrate`: applies drizzle/migrations over Neon's direct (unpooled) address. */
async function main() {
  const pool = new Pool({ connectionString: directConnectionString(requireEnv("DATABASE_URL")), max: 1 });
  try {
    await migrate(drizzle({ client: pool, casing: drizzleCasing }), { migrationsFolder: "drizzle/migrations" });
    console.log("Migrations applied.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Migration failed.");
  process.exit(1);
});
