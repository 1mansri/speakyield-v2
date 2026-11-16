/**
 * The first-visit story (docs/03 "First visit", screen 13; D40): four scenes on one scrolling road,
 * each spoken line shown in a bubble beside the character who says it. The words are the docs/03
 * draft, split at the points where the speaker or the picture changes; a Samastipur speaker must
 * read it aloud, and women must be among the testers, before it ships.
 *
 * `phone` is the app's own voice, coming from the farmer's phone; `farmer` is the farmer speaking.
 * The audio is one file (`pnpm tts:pregenerate`): every line is spoken separately, joined with the
 * pauses below, and laid over a quiet background bed, so each line has an exact cue time.
 */
export type StorySpeaker = "phone" | "farmer";

export interface StoryLine {
  who: StorySpeaker;
  text: string;
}

export const STORY: readonly (readonly StoryLine[])[] = [
  [
    { who: "phone", text: "नमस्ते. यह बोलकर बेचें है." },
    { who: "phone", text: "यह सब्ज़ी का मंडी भाव बताता है और माल बेचने में मदद करता है." },
  ],
  [
    { who: "phone", text: "बटन दबाइए और पूछिए:" },
    { who: "farmer", text: "आज परवल का भाव क्या है?" },
  ],
  [{ who: "phone", text: "फ़ोन आपको मंडी का भाव बताएगा, मंडी के नाम और तारीख़ के साथ." }],
  [
    { who: "phone", text: "बेचना हो तो बोलिए, ख़रीदार आपको फ़ोन करेंगे." },
    { who: "phone", text: "यह मुफ़्त है. इससे फ़ोन में कुछ ख़राब नहीं होगा." },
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
