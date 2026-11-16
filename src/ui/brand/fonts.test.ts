import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import subset from "./fonts/subset.json";

/**
 * The self-hosted fonts hold only the glyphs the product's Hindi needs (scripts/fonts-subset.py).
 * If this fails, Hindi text in the code or reference data changed: re-run the script and commit
 * src/ui/brand/fonts/. The corpus rule here must match the script's.
 */
const ROOT = path.resolve(import.meta.dirname, "../../..");
const WORD = /[ऀ-ॿ]+/g;

function walk(dir: string, exts: string[]): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p, exts);
    return exts.some((x) => e.name.endsWith(x)) && !e.name.includes(".test.") ? [p] : [];
  });
}

describe("shared fonts", () => {
  it("were subset from the current Hindi text", () => {
    const files = [...walk(path.join(ROOT, "src"), [".ts", ".tsx"]), ...walk(path.join(ROOT, "drizzle"), [".ts"])];
    const words = new Set<string>();
    for (const f of files) for (const w of readFileSync(f, "utf8").match(WORD) ?? []) words.add(w);
    // Python sorts by code point; so does this comparator.
    const sorted = [...words].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    expect(createHash("sha256").update(sorted.join("\n")).digest("hex")).toBe(subset.corpusSha256);
  });

  it("stay within the 90 KB budget for all four files (docs/12 §5)", () => {
    expect(subset.totalBytes).toBeLessThanOrEqual(90 * 1024);
  });

  it("keep the public pages' grain faces within their 100 KB budget (D44)", () => {
    expect(subset.siteBytes).toBeLessThanOrEqual(100 * 1024);
  });
});
