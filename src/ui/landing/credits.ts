import { CROP_PHOTO_CREDITS } from "@/ui/content/credits";
import { SITE } from "./content";

/** The footer's one credits line: every crop photograph's author and licence, once each. */
export function credits(): string {
  const people = [...new Set(Object.values(CROP_PHOTO_CREDITS).map((c) => `${c.author} (${c.licence})`))].join(", ");
  return `Crop photographs in the app screens, from Wikimedia Commons: ${people}. All drawings are original, by ${SITE.team}.`;
}
