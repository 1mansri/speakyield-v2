/**
 * The first-visit story (docs/13 "The story", D47): five scenes of a call with the AI agent. Scenes
 * 1–4 show the vision (the agent, every nearby mandi's price, a buyer joining and the deal agreed,
 * pickup from home); scene 5 says what works today and hands over to the first price. Each line is
 * spoken and shown as a card. Every line was checked for sense and for how it sounds aloud (docs/13,
 * the before/after table); a Samastipur speaker must still read it aloud, and women must be among
 * the testers, before it ships. Scenes 2–3 are also the landing page's mic clip.
 *
 * `phone` is the app's own voice (the agent, a woman's); `farmer` is the farmer, in his own voice
 * (config.audio.storyFarmerSpeaker, D43), so the two never sound alike. `spoken`, when present, is
 * what the voice is given instead of `text` (Latin "AI" is spelled for it in Devanagari).
 * The audio is one file (`pnpm tts:pregenerate`): every line is spoken separately, joined with the
 * pauses below, and laid over a quiet background bed, so each line has an exact cue time.
 */
export type StorySpeaker = "phone" | "farmer";

export interface StoryLine {
  who: StorySpeaker;
  text: string;
  spoken?: string;
}

export const STORY: readonly (readonly StoryLine[])[] = [
  [{ who: "phone", text: "नमस्ते! मैं आपकी AI एजेंट हूँ। बोलकर पूछिए।", spoken: "नमस्ते! मैं आपकी एआई एजेंट हूँ। बोलकर पूछिए।" }],
  [
    { who: "farmer", text: "आज फूलगोभी का भाव क्या है?" },
    { who: "phone", text: "आस-पास की हर मंडी का भाव, अभी बताती हूँ।" },
  ],
  [
    { who: "phone", text: "ख़रीदार से भी यहीं बात करा देती हूँ। भाव तय कर लीजिए।" },
    { who: "farmer", text: "ठीक है, सौदा पक्का।" },
  ],
  [{ who: "phone", text: "अब गाड़ी घर से ही माल उठा लेगी।" }],
  [
    { who: "phone", text: "फ़िलहाल भाव पूछिए। बेचने की सुविधा आपके इलाक़े में आते ही यहीं मिलेगी।" },
    { who: "phone", text: "इसका कोई पैसा नहीं लगता। हम OTP, बैंक या आधार कभी नहीं माँगते।" },
  ],
];

/** Every line in order, with its scene. */
export const STORY_LINES = STORY.flatMap((lines, scene) => lines.map((line, i) => ({ ...line, scene, first: i === 0 })));

/** The scenes the landing page's mic plays (docs/13): the price, then the buyer and the deal. */
export const LANDING_SCENES: readonly number[] = [1, 2];

/** Silence between two lines of one scene, and between scenes (the road moves in the longer one). */
export const STORY_LINE_PAUSE_MS = 200;
export const STORY_SCENE_PAUSE_MS = 420;
/** The background bed sits this far below the narration (docs/03: at least 15 dB). */
export const STORY_BED_BELOW_DB = 20;
/** The story's ceiling (docs/03 "Limits"). */
export const STORY_MAX_MS = 25_000;
