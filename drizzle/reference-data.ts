import type { crops, markets, transportRates, villages } from "../src/adapters/db/schema";

/**
 * Reference data for `pnpm db:seed` (docs/04). Nothing here is invented: every value names its source.
 * Prices, buyers, listings and users are never seeded.
 */

type Alias = { alias: string; script: "devanagari" | "latin" };

/**
 * The seven crops (docs/01): the interview crops plus the deck's maize and potato.
 * `agmarknetName` must match the feed's commodity name exactly; it is confirmed against
 * eval/price-coverage.md ("How the feed names our crops").
 * Aliases are the common spoken and written names; evaluation errors add more (docs/05).
 */
export const CROPS: (typeof crops.$inferInsert & { aliases: Alias[] })[] = [
  {
    slug: "parwal",
    nameHi: "परवल",
    nameEn: "Pointed gourd",
    agmarknetName: "Pointed gourd (Parval)",
    unitDisplay: "kg",
    aliases: [
      { alias: "परवल", script: "devanagari" },
      { alias: "पटल", script: "devanagari" },
      { alias: "parwal", script: "latin" },
      { alias: "parval", script: "latin" },
    ],
  },
  {
    slug: "bhindi",
    nameHi: "भिंडी",
    nameEn: "Okra",
    agmarknetName: "Bhindi(Ladies Finger)",
    unitDisplay: "kg",
    aliases: [
      { alias: "भिंडी", script: "devanagari" },
      { alias: "भिन्डी", script: "devanagari" },
      { alias: "bhindi", script: "latin" },
      { alias: "okra", script: "latin" },
    ],
  },
  {
    slug: "phool-gobhi",
    nameHi: "फूलगोभी",
    nameEn: "Cauliflower",
    agmarknetName: "Cauliflower",
    unitDisplay: "kg",
    aliases: [
      { alias: "फूलगोभी", script: "devanagari" },
      { alias: "फूल गोभी", script: "devanagari" },
      { alias: "गोभी", script: "devanagari" },
      { alias: "gobhi", script: "latin" },
      { alias: "gobi", script: "latin" },
      { alias: "cauliflower", script: "latin" },
    ],
  },
  {
    slug: "kheera",
    nameHi: "खीरा",
    nameEn: "Cucumber",
    agmarknetName: "Cucumbar(Kheera)",
    unitDisplay: "kg",
    aliases: [
      { alias: "खीरा", script: "devanagari" },
      { alias: "kheera", script: "latin" },
      { alias: "khira", script: "latin" },
      { alias: "cucumber", script: "latin" },
    ],
  },
  {
    slug: "mirch",
    nameHi: "मिर्च",
    nameEn: "Green chilli",
    agmarknetName: "Green Chilli",
    unitDisplay: "kg",
    aliases: [
      { alias: "मिर्च", script: "devanagari" },
      { alias: "मिर्ची", script: "devanagari" },
      { alias: "हरी मिर्च", script: "devanagari" },
      { alias: "mirch", script: "latin" },
      { alias: "mirchi", script: "latin" },
    ],
  },
  {
    slug: "aloo",
    nameHi: "आलू",
    nameEn: "Potato",
    agmarknetName: "Potato",
    unitDisplay: "kg",
    aliases: [
      { alias: "आलू", script: "devanagari" },
      { alias: "aloo", script: "latin" },
      { alias: "alu", script: "latin" },
      { alias: "potato", script: "latin" },
    ],
  },
  {
    slug: "makka",
    nameHi: "मक्का",
    nameEn: "Maize",
    agmarknetName: "Maize",
    unitDisplay: "quintal",
    aliases: [
      { alias: "मक्का", script: "devanagari" },
      { alias: "मकई", script: "devanagari" },
      { alias: "makka", script: "latin" },
      { alias: "makai", script: "latin" },
      { alias: "maize", script: "latin" },
    ],
  },
];

/** Villages: Malti (Ujiarpur) first, then nearby census villages. Coordinates must name their source. */
export const VILLAGES: (typeof villages.$inferInsert & { coordinateSource: string })[] = [];

/** Markets chosen from eval/price-coverage.md. `agmarknetMarket` is the feed's exact spelling. */
export const MARKETS: (typeof markets.$inferInsert & { coordinateSource: string })[] = [];

/**
 * One interview data point (RESEARCH.md §10.2, Q10–11): ₹100–200 a round trip from Malti to
 * Bazar Samiti, Samastipur, 12 km. The midpoint ₹150, spread over an assumed 5-quintal load
 * (the quantity in the demo script), is ₹2.50 per quintal per km. Shown as "अनुमानित भाड़ा".
 */
export const TRANSPORT_RATE: typeof transportRates.$inferInsert = {
  label: "अनुमानित भाड़ा (interview, Malti)",
  basePaise: 0,
  paisePerQtlKm: 250,
  freeKm: 0,
  basis:
    "Farmer interview, Malti (RESEARCH.md §10.2 Q10-11): Rs 100-200 per round trip to Bazar Samiti Samastipur, 12 km. Midpoint Rs 150 over an assumed 5-quintal load = Rs 2.50 per quintal per km. One data point; to be replaced by field-measured costs.",
  active: true,
};
