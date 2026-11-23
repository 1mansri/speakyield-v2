import { FARMER_CALL_NOTICE_HI } from "../domain/farmer";
import { clockSpoken } from "./offerReply";
import { rupeesExactSpoken } from "./rupees";

/**
 * The sentences the phone agent reads as given (D49 a, rule 3): every fact in them comes from the
 * database through these templates, and every number is in words so the transcript check can
 * compare what was said. One function per situation; no sentence is built anywhere else.
 */

const UNIT_HI = { kg: "किलो", quintal: "क्विंटल" } as const;
type Unit = keyof typeof UNIT_HI;

/** "आलू", "आलू और परवल", "आलू, परवल और भिंडी". */
export function listHi(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} और ${names[names.length - 1]}`;
}

export const agentSay = {
  greetNew: () => "नमस्ते, मैं स्पीकयील्ड से बोल रहा हूँ. किस फ़सल का भाव जानना है?",
  greetFarmer: (name: string | null) => `नमस्ते${name ? ` ${name} जी` : ""}, मैं स्पीकयील्ड से बोल रहा हूँ. किस फ़सल का भाव जानना है?`,
  greetBuyer: (businessName: string) => `नमस्ते ${businessName}, मैं स्पीकयील्ड से बोल रहा हूँ. किसी फ़सल का भाव बदलना है, या कॉल लेना चालू या बंद करना है?`,
  greetPartner: (name: string) => `नमस्ते ${name} जी, मैं स्पीकयील्ड से बोल रहा हूँ. पिकअप का काम अभी वेबसाइट पर ही होता है.`,
  greetBlocked: () => "नमस्ते, मैं स्पीकयील्ड से बोल रहा हूँ. आपका खाता अभी बंद है, कृपया वेबसाइट पर संपर्क कीजिए.",

  unknownCrop: (cropNames: string[]) => `यह फ़सल मैं पहचान नहीं पाया. मेरे पास इन फ़सलों के भाव हैं: ${listHi(cropNames)}.`,
  /** No village yet: the price depends on the nearest mandis and the village's buyers, so nothing is claimed before it. */
  askVillageForPrice: (cropName: string) => `${cropName} का भाव आपके गाँव के पास की मंडी और ख़रीदारों से बताते हैं. अपने गाँव का नाम बताइए.`,
  unknownVillage: (villageNames: string[]) => `यह गाँव अभी हमारी सूची में नहीं है. हम अभी इन गाँवों में काम करते हैं: ${listHi(villageNames)}.`,

  askCrops: (cropNames: string[]) => `आप कौन सी फ़सल बेचते हैं? जैसे ${listHi(cropNames)}.`,
  askConsent: () => `${FARMER_CALL_NOTICE_HI} क्या आप सहमत हैं?`,
  noConsent: () => "ठीक है, आपका नंबर दर्ज नहीं किया. भाव आप कभी भी पूछ सकते हैं.",
  noCallerNumber: () => "आपका नंबर नहीं मिल पाया, इसलिए इस कॉल पर नाम दर्ज नहीं हो सकता. भाव आप पूछ सकते हैं.",
  numberIsStaff: () => "यह नंबर ख़रीदार या डिलीवरी साथी के नाम से दर्ज है, इसलिए किसान के रूप में दर्ज नहीं हो सकता.",
  farmerRegistered: (villageName: string, cropNames: string[]) => `धन्यवाद. आप ${villageName} गाँव से ${listHi(cropNames)} के किसान के रूप में दर्ज हो गए.`,

  notApprovedBuyer: () => "यह सुविधा केवल स्वीकृत ख़रीदारों के लिए है. वेबसाइट पर अपनी प्रोफ़ाइल देखिए.",
  notYourCrop: (cropName: string) => `${cropName} आपकी प्रोफ़ाइल की फ़सलों में नहीं है. वेबसाइट पर प्रोफ़ाइल में जोड़िए.`,
  noOfferYet: (cropName: string) => `आपका ${cropName} का कोई भाव अभी तक नहीं है. पहला भाव वेबसाइट पर डालिए, उसके बाद फ़ोन से बदल सकते हैं.`,
  changeNotUnderstood: () => "नया भाव, या कितने रुपये बढ़ाने या घटाने हैं, रुपये में बोलिए.",
  changeTooBig: () => "एक बार में बीस प्रतिशत से ज़्यादा बदलाव फ़ोन पर नहीं होता. यह बदलाव वेबसाइट पर कीजिए.",
  changeInvalid: () => "इस भाव पर कटौती के बाद किसान को कुछ नहीं बचेगा, या भाव सीमा से बाहर है. वेबसाइट पर देखिए.",
  readBack: (p: { cropName: string; unit: Unit; newPaise: number; oldPaise: number; oldLive: boolean; validUntil: string }) =>
    `${p.cropName} का नया भाव ${rupeesExactSpoken(p.newPaise)} ${UNIT_HI[p.unit]}, ${clockSpoken(p.validUntil)} तक. ${
      p.oldLive ? `अभी ${rupeesExactSpoken(p.oldPaise)} है.` : `पिछला भाव ${rupeesExactSpoken(p.oldPaise)} था, जो अब चालू नहीं है.`
    } क्या यह सही है?`,
  changeSaved: (p: { cropName: string; unit: Unit; newPaise: number; validUntil: string }) =>
    `हो गया. ${p.cropName} का भाव ${rupeesExactSpoken(p.newPaise)} ${UNIT_HI[p.unit]} कर दिया, ${clockSpoken(p.validUntil)} तक. वेबसाइट पर भी दिख रहा है.`,
  changeCancelled: () => "ठीक है, भाव नहीं बदला.",
  confirmationExpired: () => "बहुत देर हो गई, यह बदलाव रद्द हो गया. भाव फिर से बोलिए.",
  answerUnclear: () => "माफ़ कीजिए, हाँ या ना में बताइए.",

  availableOn: () => "ठीक है. अब किसान के सौदे के लिए आपको कॉल आएगी, और सूचना भी मिलेगी.",
  availableOff: () => "ठीक है. अब कॉल नहीं आएगी, सिर्फ़ सूचना मिलेगी.",

  /**
   * The greeting of our call to a number typed on the website: the question comes first. No "ही"
   * in it: the answer "मैंने ही किया था" was heard as "मैंने नहीं किया था" (23 Nov 2026).
   */
  askPhoneConfirm: () => "नमस्ते, मैं स्पीकयील्ड से बोल रहा हूँ. हमारी वेबसाइट पर यह नंबर किसान के रूप में डाला गया है. क्या यह नंबर आपने डाला था? हाँ या ना बताइए.",
  /** The last sentences of the confirmation call: each ends the call with "नमस्ते". */
  phoneConfirmed: () => "धन्यवाद, आपका नंबर पक्का हो गया. अब आप वेबसाइट पर आगे बढ़ सकते हैं. नमस्ते.",
  phoneNotConfirmed: () => "ठीक है, यह नंबर दर्ज नहीं किया गया. नमस्ते.",
  phoneConfirmationGone: () => "यह पुष्टि अब पुरानी हो गई है. कृपया वेबसाइट पर फिर से नंबर डालिए. नमस्ते.",

  failed: () => "माफ़ कीजिए, अभी जानकारी नहीं मिल पा रही. थोड़ी देर बाद फिर कोशिश कीजिए.",
} as const;
