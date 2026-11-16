/**
 * Crop photographs on the farmer screens (docs/03 "Identity": real photographs under a free licence,
 * with their source recorded here). Each is cropped square and saved as 192 px WebP in public/crops/.
 * To be replaced by the team's own photographs of Samastipur produce when they exist.
 */
export const CROP_PHOTO_CREDITS: Record<string, { file: string; source: string; author: string; licence: string; licenceUrl: string }> = {
  parwal: {
    file: "/crops/parwal.webp",
    source: "https://commons.wikimedia.org/wiki/File:Trichosanthes_dioica_(fruit).jpg",
    author: "Rocky Masum",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
  },
  bhindi: {
    file: "/crops/bhindi.webp",
    source: "https://commons.wikimedia.org/wiki/File:Quiabo.jpg",
    author: "ArionStar",
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
  "phool-gobhi": {
    file: "/crops/phool-gobhi.webp",
    source: "https://commons.wikimedia.org/wiki/File:India_-_Koyambedu_Market_-_Cauliflower_01_(3986199101).jpg",
    author: "McKay Savage from London, UK",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0",
  },
  kheera: {
    file: "/crops/kheera.webp",
    source: "https://commons.wikimedia.org/wiki/File:Cucumbers_(Unsplash).jpg",
    author: "Harshal Hirve",
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
  mirch: {
    file: "/crops/mirch.webp",
    source: "https://commons.wikimedia.org/wiki/File:Chili_3.jpg",
    author: "GTSPACE",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
  },
  aloo: {
    file: "/crops/aloo.webp",
    source: "https://commons.wikimedia.org/wiki/File:India_-_Koyambedu_Market_-_Potatoes_01_(3987050638).jpg",
    author: "McKay Savage from London, UK",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0",
  },
  makka: {
    file: "/crops/makka.webp",
    source: "https://commons.wikimedia.org/wiki/File:CORN_HARVEST_ear_cu_(48981111526).jpg",
    author: "Alabama Extension (Katie Nichols)",
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
};

export function cropPhoto(slug: string): string | null {
  return CROP_PHOTO_CREDITS[slug]?.file ?? null;
}
