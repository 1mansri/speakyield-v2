import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image runs the standalone server (docs/02, D19).
  output: "standalone",
  // Every route here serves per-request data, so the classic dynamic model is used
  // instead of Cache Components (see Next docs: "Caching without Cache Components").
  cacheComponents: false,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
