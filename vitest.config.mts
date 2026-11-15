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
          include: ["src/core/**/*.test.ts", "src/composition/**/*.test.ts", "scripts/**/*.test.ts"],
        },
      },
      {
        // Adapter tests start an in-process Postgres (PGlite). Several WASM instances at once
        // occasionally crashed a worker, so these files run one at a time.
        extends: true,
        test: {
          name: "adapters",
          include: ["src/adapters/**/*.test.ts", "src/app/**/*.test.ts", "drizzle/**/*.test.ts"],
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
