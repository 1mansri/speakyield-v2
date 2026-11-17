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
} as const;

export type PhraseId = keyof typeof PHRASES;
