import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          // Vitest needs distinct group orders for projects with different worker counts.
          sequence: { groupOrder: 0 },
          include: ["src/core/**/*.test.ts", "src/composition/**/*.test.ts", "src/ui/**/*.test.ts", "scripts/**/*.test.ts"],
        },
      },
      {
        // Adapter tests use an in-process Postgres (PGlite). Several WASM instances at once
        // occasionally crashed a worker, so these files run one at a time, in one worker without
        // isolation, and share one instance that each test empties (src/adapters/db/testing/pgliteDb.ts).
        // None of these files mocks modules or stubs globals; keep it that way or isolate the file.
        extends: true,
        test: {
          name: "adapters",
          include: ["src/adapters/**/*.test.ts", "src/app/**/*.test.ts", "drizzle/**/*.test.ts"],
          fileParallelism: false,
          isolate: false,
          sequence: { groupOrder: 1 },
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
