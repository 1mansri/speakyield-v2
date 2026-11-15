import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "drizzle/**/*.test.ts", "scripts/**/*.test.ts"],
    // PGlite-backed repository tests start an in-process Postgres; give them room.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
