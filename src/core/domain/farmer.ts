import { cleanLine } from "./earlyAccess";

/**
 * A farmer's registration (D48 c): only what selling needs: the village, the crops, and if they
 * like a name for a buyer to greet them by. The number is the identity; there is no password.
 */

/** The notice a farmer agrees to, on the website by a tick and on a call by a spoken yes. */
export const FARMER_NOTICE_VERSION = "farmer-2026-11-21";

/** The notice in the words the agent reads and the website shows (docs/06). */
export const FARMER_NOTICE_HI =
  "सौदा कराने के लिए हम आपका नंबर, गाँव और फ़सल अपने पास रखते हैं. आपका नंबर ख़रीदार को सिर्फ़ सौदा पक्का होने पर दिखेगा. इसमें कोई पैसा नहीं लगता, और आप जब चाहें नंबर हटवा सकते हैं.";

/** Said on a call only: the call's text is kept for checking and deleted after 30 days. */
export const FARMER_CALL_NOTICE_HI = `${FARMER_NOTICE_HI} इस बातचीत की लिखावट जाँच के लिए रखी जाती है और तीस दिन में मिटा दी जाती है.`;

export const FARMER_MAX_CROPS = 10;
export const SPOKEN_NAME_MAX = 40;

export type FarmerField = "phone" | "villageId" | "cropIds" | "agreed";

/** Ids the registration may refer to, from the reference data. */
export function checkFarmerChoices(
  input: { villageId: number; cropIds: number[] },
  known: { villageIds: ReadonlySet<number>; cropIds: ReadonlySet<number> },
): FarmerField[] {
  const fields: FarmerField[] = [];
  if (!known.villageIds.has(input.villageId)) fields.push("villageId");
  const crops = new Set(input.cropIds);
  if (crops.size === 0 || crops.size > FARMER_MAX_CROPS || ![...crops].every((c) => known.cropIds.has(c))) fields.push("cropIds");
  return fields;
}

/** A spoken name, cleaned; null when nothing usable was said. */
export function cleanSpokenName(raw: string | undefined): string | null {
  return cleanLine(raw ?? "", SPOKEN_NAME_MAX) || null;
}
