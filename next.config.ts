import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image runs the standalone server (docs/02, D19).
  output: "standalone",
  // Every route here serves per-request data, so the classic dynamic model is used
  // instead of Cache Components (see Next docs: "Caching without Cache Components").
  cacheComponents: false,
  poweredByHeader: false,
  // docs/12 §2: the API is never indexed; the standby copy (any build not made by Vercel, such as
  // the Docker image) is never indexed, so the second domain is never a duplicate. VERCEL is set by
  // Vercel during its builds; the primary address itself is a constant in src/composition/config.ts.
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex" }];
    return [
      { source: "/api/:path*", headers: noindex },
      ...(process.env.VERCEL ? [] : [{ source: "/:path*", headers: noindex }]),
    ];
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
