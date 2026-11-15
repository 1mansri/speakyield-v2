import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { prepareLexicon } from "../src/core/understanding/lexicon";
import { understand } from "../src/core/understanding/understand";
import { CROPS, MARKETS } from "./reference-data";

// eval/price-coverage.json is written by `pnpm prices:coverage` from the live feed. Matching on the
// commodity name is exact, so a seeded name the feed does not use silently drops every price row.
const coverage = z
  .object({ commodities: z.array(z.string()), cropNames: z.record(z.string(), z.array(z.string())) })
  .parse(JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../eval/price-coverage.json"), "utf8")));

describe("seeded crop names match the price feed", () => {
  it.each(CROPS.map((c) => [c.slug, c.agmarknetName] as const))(
    "%s: agmarknetName %j is a commodity name the feed uses",
    (slug, agmarknetName) => {
      expect(coverage.commodities).toContain(agmarknetName);
      expect(coverage.cropNames[slug] ?? []).toContain(agmarknetName);
    },
  );
});

describe("market names that are spoken", () => {
  it.each(MARKETS.map((m) => [m.slug, m.spokenNameHi] as const))(
    "%s: spoken name %j has only Devanagari words and spaces (no brackets a voice would read out)",
    (_slug, spoken) => {
      expect(spoken).toMatch(/^[ऀ-ॿ]+(?: [ऀ-ॿ]+)*$/);
    },
  );
});

describe("every seeded crop name is understood as that crop", () => {
  const lexicon = prepareLexicon(CROPS.flatMap((c) => [c.nameHi, ...c.aliases.map((a) => a.alias)].map((alias) => ({ cropSlug: c.slug, alias }))));
  it.each(CROPS.flatMap((c) => [c.nameHi, ...c.aliases.map((a) => a.alias)].map((alias) => [alias, c.slug] as const)))(
    "%j alone, and in \"… का भाव क्या है\", is %s",
    (alias, slug) => {
      expect(understand(alias, lexicon).intent).toEqual({ kind: "ASK_PRICE", crop: slug });
      expect(understand(`आज ${alias} का भाव क्या है`, lexicon).intent).toEqual({ kind: "ASK_PRICE", crop: slug });
    },
  );
});
