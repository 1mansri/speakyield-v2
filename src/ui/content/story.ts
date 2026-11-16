/**
 * The first-visit story (docs/03 "First visit", screen 13; D40): four scenes on one scrolling road,
 * each spoken line shown in a bubble beside the character who says it. The words are the docs/03
 * script, split at the points where the speaker or the picture changes; a Samastipur speaker must
 * read it aloud, and women must be among the testers, before it ships.
 *
 * `phone` is the app's own voice, coming from the farmer's phone; `farmer` is the farmer speaking,
 * in his own voice (config.audio.storyFarmerSpeaker, D43), so the two characters never sound alike.
 * The audio is one file (`pnpm tts:pregenerate`): every line is spoken separately, joined with the
 * pauses below, and laid over a quiet background bed, so each line has an exact cue time.
 */
export type StorySpeaker = "phone" | "farmer";

export interface StoryLine {
  who: StorySpeaker;
  text: string;
}

/**
 * Wording rewritten in everyday spoken Hindi (D43, 16 Nov 2026): the app speaks in the first person
 * as one helper ("मैं … बताऊँगी", like the help line), not as a product announcing its name; selling,
 * which is not built yet, is promised as "जल्द ही", never as something that works today.
 */
export const STORY: readonly (readonly StoryLine[])[] = [
  [
    { who: "phone", text: "नमस्ते जी! अब भाव जानने के लिए मंडी तक नहीं जाना पड़ेगा." },
    { who: "phone", text: "मैं आपको रोज़ का मंडी भाव बताऊँगी." },
  ],
  [
    { who: "phone", text: "बस लाल बटन दबाइए और पूछिए," },
    { who: "farmer", text: "आज परवल का भाव क्या है?" },
  ],
  [{ who: "phone", text: "मैं भाव बताऊँगी, साथ में मंडी का नाम और तारीख़ भी." }],
  [
    { who: "phone", text: "जल्द ही आप बोलकर माल भी बेच पाएँगे, ख़रीदार ख़ुद फ़ोन करेंगे." },
    { who: "phone", text: "यह मुफ़्त है, और फ़ोन को कोई नुक़सान नहीं होगा." },
    { who: "phone", text: "हम कभी OTP, बैंक या आधार की जानकारी नहीं माँगते." },
  ],
];

/** Every line in order, with its scene. */
export const STORY_LINES = STORY.flatMap((lines, scene) => lines.map((line, i) => ({ ...line, scene, first: i === 0 })));

/** Silence between two lines of one scene, and between scenes (the road moves in the longer one). */
export const STORY_LINE_PAUSE_MS = 200;
export const STORY_SCENE_PAUSE_MS = 420;
/** The background bed sits this far below the narration (docs/03: at least 15 dB). */
export const STORY_BED_BELOW_DB = 20;
/** The story's ceiling (docs/03 "Limits"). */
export const STORY_MAX_MS = 25_000;
