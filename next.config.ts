import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image runs the standalone server (docs/02, D19).
  output: "standalone",
  // Every route here serves per-request data, so the classic dynamic model is used
  // instead of Cache Components (see Next docs: "Caching without Cache Components").
  cacheComponents: false,
  poweredByHeader: false,
  experimental: {
    // Two root layouts, (site) and (farmer), so unmatched addresses need app/global-not-found.tsx.
    globalNotFound: true,
  },
  turbopack: {
    // Pinned to this folder: the parent holds design work and browser-test output, and watching it
    // made the dev server rebuild and reload the page whenever a file there changed.
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
