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
 * Aliases are the common spoken and written names, a few spelling variants a recogniser writes
 * (पड़वल, खिरा, आलु) and the Maithili/Bhojpuri मिरचाई; evaluation errors add more (docs/05).
 */
export const CROPS: (typeof crops.$inferInsert & { aliases: Alias[] })[] = [
  {
    slug: "parwal",
    nameHi: "परवल",
    nameEn: "Pointed gourd",
    agmarknetName: "Pointed gourd(Parval)",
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

/**
 * Villages: Malti (Ujiarpur) first, then places on the road from Malti to Bazar Samiti named by the
 * team (15 Nov 2026). Coordinates come from public sources, not team pins; replacing one with a
 * team pin re-routes its distances on the next `pnpm db:seed`.
 * Still missing: "Bisanpur" — several census villages carry the name near Malti (Bisunpur
 * Hakimabad 236589, Bishunpur Hakimabad 236586, Bishunpur Sahthu 237065); the team must say which.
 */
export const VILLAGES: (typeof villages.$inferInsert & { coordinateSource: string })[] = [
  {
    slug: "malti",
    nameHi: "मालती",
    block: "Ujiarpur",
    district: "Samastipur",
    lat: 25.831099,
    lng: 85.810681,
    coordinateSource:
      "villageinfo.in village point for Malti, Census 2011 code 237069 (approximate, about 1 km); consistent with the census directory's 8 km to Samastipur and 7 km to Ujiarpur",
  },
  {
    slug: "jitwarpur-chauth",
    nameHi: "जितवारपुर चौथ",
    block: "Samastipur",
    district: "Samastipur",
    lat: 25.84182,
    lng: 85.8122,
    coordinateSource: "OpenStreetMap way 1567683043 (place=town, Jitwarpur Chauth), centre of the mapped outline; Census 2011 code 236585",
  },
  {
    slug: "bahadurpur",
    nameHi: "बहादुरपुर",
    block: "Samastipur",
    district: "Samastipur",
    lat: 25.85596,
    lng: 85.79719,
    coordinateSource: "OpenStreetMap way 1360676008 (landuse=residential, Bahadurpur, Samastipur 848101), centre of the mapped area; part of Samastipur town",
  },
];

/**
 * Markets chosen from eval/price-coverage.md (60-day table): Bazar Samiti plus the nearest feed
 * markets that report our crops. `agmarknetMarket` and `district` are the feed's exact spelling.
 * `nameHi` is the place only: the reply templates add "मंडी" after it. `spokenNameHi` is the same
 * place as a voice says it, with no brackets (to be read aloud by a Samastipur speaker before launch).
 * No public source maps the yards themselves, so each point is the town centre from OpenStreetMap
 * and the road distance is approximate until the team pins the yard.
 * Left out: Saidpurhat APMC (the only Bihar market reporting maize), because no public source
 * places it; add it when the team pins it.
 * fee_bps is 0 for every market: Bihar repealed its APMC Act in 2006, but reports describe fees of
 * about 2% and commission agents' cuts in practice, and no source gives a rate for these markets.
 * The net is therefore before any commission; to be replaced by a rate from a Malti sale receipt.
 */
export const MARKETS: (typeof markets.$inferInsert & { coordinateSource: string })[] = [
  {
    slug: "samastipur-bazar-samiti",
    nameHi: "समस्तीपुर",
    spokenNameHi: "समस्तीपुर",
    nameEn: "Bazar Samiti, Samastipur",
    agmarknetMarket: "Samastipur APMC",
    district: "Samastipur",
    lat: 25.85968,
    lng: 85.7839,
    kind: "mandi",
    feeBps: 0,
    coordinateSource: "OpenStreetMap node 245739285 (Samastipur town centre), not the yard: approximate",
  },
  {
    slug: "tajpur",
    nameHi: "ताजपुर",
    spokenNameHi: "ताजपुर",
    nameEn: "Tajpur",
    agmarknetMarket: "Tajpur APMC",
    district: "Samastipur",
    lat: 25.85536,
    lng: 85.67285,
    kind: "mandi",
    feeBps: 0,
    coordinateSource: "OpenStreetMap node 245739256 (Tajpur), not the yard: approximate",
  },
  {
    slug: "teghra",
    nameHi: "तेघड़ा",
    spokenNameHi: "तेघड़ा",
    nameEn: "Teghra",
    agmarknetMarket: "Teghra APMC",
    district: "Begusarai",
    lat: 25.49201,
    lng: 85.9426,
    kind: "mandi",
    feeBps: 0,
    coordinateSource: "OpenStreetMap node 894091385 (Teghra town), not the yard: approximate",
  },
  {
    slug: "muzaffarpur-bhagwanpur",
    nameHi: "भगवानपुर (मुज़फ़्फ़रपुर)",
    spokenNameHi: "मुज़फ़्फ़रपुर भगवानपुर",
    nameEn: "Bhagwanpur Mandi, Muzaffarpur",
    agmarknetMarket: "Bhagwanpur Mandi APMC",
    district: "Muzaffarpur",
    lat: 26.11829,
    lng: 85.38579,
    kind: "mandi",
    feeBps: 0,
    coordinateSource: "OpenStreetMap node 566622644 (Muzaffarpur city centre), not the yard: approximate",
  },
  {
    slug: "khagaria",
    nameHi: "खगड़िया",
    spokenNameHi: "खगड़िया",
    nameEn: "Khagaria",
    agmarknetMarket: "Khagaria APMC",
    district: "Khagaria",
    lat: 25.51125,
    lng: 86.47566,
    kind: "mandi",
    feeBps: 0,
    coordinateSource: "OpenStreetMap node 568480417 (Khagaria town centre), not the yard: approximate",
  },
];

/**
 * Team account (15 Nov 2026), matching the farmer interview (RESEARCH.md §10.2, Q10–11): an
 * e-rickshaw (toto) charges ₹100–200 to carry vegetables from a Malti farmer's house to a known
 * commission agent at Bazar Samiti, about 10 km. Listed e-rickshaw loader payloads are 350–500 kg,
 * so a full load is about 5 quintals (also the demo quantity). Midpoint ₹150 / (5 qtl × 10 km) =
 * ₹3.00 per quintal per km. Extending a toto fare to far markets is an approximation: those trips
 * would go by pickup. Shown as "अनुमानित भाड़ा".
 */
export const TRANSPORT_RATE: typeof transportRates.$inferInsert = {
  label: "अनुमानित भाड़ा (टोटो, मालती)",
  basePaise: 0,
  paisePerQtlKm: 300,
  freeKm: 0,
  basis:
    "Team account and farmer interview, Malti (RESEARCH.md §10.2 Q10-11): e-rickshaw Rs 100-200 per trip, house to Bazar Samiti Samastipur, about 10 km. Midpoint Rs 150 over a full e-rickshaw load of about 5 quintals (listed loader payloads 350-500 kg) = Rs 3.00 per quintal per km. Toto fare extended linearly to farther markets; to be replaced by field-measured costs.",
  active: true,
};
