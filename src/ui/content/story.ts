/**
 * The first-visit story (docs/03 "First visit", screen 13; D29, D30): four drawn scenes and one
 * audio file of about 20 seconds. The script is the draft from docs/03; a Samastipur speaker must
 * read it aloud, and women must be among the testers, before it ships.
 */
export const STORY_SCENES = [
  "नमस्ते. यह बोलकर बेचें है. यह सब्ज़ी का मंडी भाव बताता है और माल बेचने में मदद करता है.",
  "बटन दबाइए और पूछिए: आज परवल का भाव क्या है?",
  "फ़ोन आपको मंडी का भाव बताएगा, मंडी के नाम और तारीख़ के साथ.",
  "बेचना हो तो बोलिए, ख़रीदार आपको फ़ोन करेंगे. यह मुफ़्त है. इससे फ़ोन में कुछ ख़राब नहीं होगा. हम कभी OTP, बैंक या आधार की जानकारी नहीं माँगते.",
] as const;

/** Silence between scenes in the story audio. */
export const STORY_PAUSE_MS = 250;
