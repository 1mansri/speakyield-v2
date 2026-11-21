/**
 * Fixed spoken prompts of the web app (docs/03 "First visit" and screens 2, 3, 12, 14). Each is
 * synthesised ahead of time by `pnpm tts:pregenerate`, so a first-time farmer never waits for them,
 * and is also shown on screen, as the agent's card (D47). Checked for sense and for how it sounds
 * aloud (docs/13); a Samastipur speaker must still read every line aloud before launch.
 * Changing a line changes its audio hash; a test then fails until `pnpm tts:pregenerate` is run.
 */
export const PHRASES = {
  /** Returning visit, after "शुरू करें". */
  greeting: "नमस्ते! किस फ़सल का भाव बताऊँ?",
  /** First visit, step 4: the first price comes from a tap, with no prompt. */
  tapAPhoto: "किसी फ़सल की फ़ोटो दबाइए।",
  /** First visit, step 5: after the first price, the guided voice turn. */
  tryVoice: "अब आप बोलकर पूछिए: आज आलू का भाव क्या है?",
  /** Screen 14, before the browser's own microphone prompt. */
  micExplainer: "अब फ़ोन पूछेगा कि आवाज़ सुनने दें या नहीं। 'Allow' या 'अनुमति दें' दबाइए।",
  /** Listening ended with no speech: not an error, an offer of help (docs/05 §1). */
  noSpeech: "मुझे आपकी आवाज़ नहीं आई। लाल बटन दबाकर बोलिए, या फ़सल की फ़ोटो दबाइए।",
  /** Screen 12: the microphone was refused or is missing. */
  micBlocked: "माइक नहीं चल रहा। कोई बात नहीं: फ़सल की फ़ोटो दबाइए, भाव सुनाई देगा।",
  /** The voice service could not be reached: tap-only for now. */
  voiceDown: "अभी बोलकर पूछना नहीं चल रहा। फ़सल की फ़ोटो दबाकर भाव सुनिए।",
  /** No network, or the server did not answer. */
  networkError: "नेटवर्क नहीं मिल रहा। थोड़ी देर बाद फिर कोशिश कीजिए।",
  /** The "मदद" button. */
  help: "मैं सब्ज़ी का मंडी भाव बताती हूँ। लाल बटन दबाकर पूछिए: आज परवल का भाव क्या है? या फ़सल की फ़ोटो दबाइए।",
  // Registration on the website (/app/register, D48 c, B3): one card per step.
  /** Step 1: the notice (FARMER_NOTICE_HI in core, the same words), then the tick. */
  regAgree: "सौदा कराने के लिए हम आपका नंबर, गाँव और फ़सल अपने पास रखते हैं. आपका नंबर ख़रीदार को सिर्फ़ सौदा पक्का होने पर दिखेगा. इसमें कोई पैसा नहीं लगता, और आप जब चाहें नंबर हटवा सकते हैं.",
  regPhone: "अपना मोबाइल नंबर दबाइए।",
  regVillage: "आपका गाँव कौन सा है?",
  regCrops: "आप कौन सी फ़सलें उगाते हैं? सब दबाइए।",
  regCalling: "आपके इसी नंबर पर अभी हमारी कॉल आएगी। फ़ोन उठाइए और 'हाँ' बोलिए।",
  regConfirmed: "आपका नंबर पक्का हो गया। अब आप दर्ज हैं।",
  regFailed: "कॉल पर नंबर पक्का नहीं हुआ। फिर से कोशिश कीजिए।",
} as const;

export type PhraseId = keyof typeof PHRASES;
