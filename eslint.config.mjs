import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Layering (CLAUDE.md rule 2, docs/02): core is pure TypeScript.
const coreForbidden = [
  { group: ["@/adapters", "@/adapters/*", "**/adapters", "**/adapters/**"], message: "core must not import adapters; depend on a port in core/ports." },
  { group: ["@/app", "@/app/*", "**/app", "**/app/**"], message: "core must not import app routes." },
  { group: ["@/ui", "@/ui/*", "**/ui", "**/ui/**"], message: "core must not import ui." },
  { group: ["@/composition", "@/composition/*", "**/composition", "**/composition/**"], message: "core must not import the composition root." },
  { group: ["next", "next/*", "react", "react/*", "react-dom", "react-dom/*"], message: "core is framework-free." },
  { group: ["drizzle-orm", "drizzle-orm/*", "@neondatabase/*", "inngest", "inngest/*", "@electric-sql/*"], message: "core must not import vendor SDKs." },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }],
      // The 404 catch-all (src/app/[...missing]/route.ts) makes this rule read every address as a page
      // of one app, so it flags every link to /app. / and /app have separate root layouts, between
      // which Next always does a full page load, so a plain <a> is right there; links inside the
      // (site) group use next/link.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  {
    files: ["src/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: coreForbidden }],
      "no-restricted-globals": ["error", { name: "process", message: "core cannot read the environment." }, { name: "fetch", message: "core cannot do I/O; use a port." }],
    },
  },
  {
    // Only composition/env.ts reads process.env (CLAUDE.md rule 2).
    files: ["src/**/*.{ts,tsx}", "drizzle/**/*.ts", "scripts/**/*.ts", "drizzle.config.ts"],
    ignores: ["src/composition/env.ts"],
    rules: {
      "no-restricted-properties": ["error", { object: "process", property: "env", message: "Read environment variables only in src/composition/env.ts." }],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
]);

export default eslintConfig;
