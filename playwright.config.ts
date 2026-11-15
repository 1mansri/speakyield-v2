import { defineConfig, devices } from "@playwright/test";

// The tap-path smoke test runs against a running app (pnpm dev, or the Docker image),
// which reads real prices from the database. BASE_URL is a test-runner input, not an app variable.
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "low-end-android", use: { ...devices["Galaxy S9+"], viewport: { width: 360, height: 640 } } }],
});
