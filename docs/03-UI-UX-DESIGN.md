# 03 · UI and UX design

The user is a farmer who may not read, on a slow phone, possibly in sunlight, possibly holding the phone for someone else. The design goal is not "beautiful dashboard"; it is **one obvious action per screen, confirmed by sound**. Beauty comes from restraint, big type, real crop photos and one well-made motion: the mic that breathes with the farmer's voice.

Evidence behind these rules is in `RESEARCH.md` §8 (fifteen design rules). Follow those rules; this doc turns them into a spec.

## Identity (one look for the landing page and the app: D40)

The farmer app uses the same identity as the approved landing page (`10-LANDING-PAGE.md`, `design/landing2/barah-kilometre.html`): the Mithila-manner line art, the same colours and the same two typefaces. The earlier "survey sheet" look is retired.

| Token | Value | Use in the app |
|---|---|---|
| `--haldi` | `#E5A823` | page ground |
| `--kajal` | `#1B1712` | text, line work, the price slate |
| `--sindoor` | `#C8321B` | the mic, the best option, brand |
| `--neel` | `#24356F` | the main action button on a screen |
| `--patta` | `#2F7A3E` | "yes", verified, plants |
| `--chuna` | `#F3EEDD` | answer cards, frieze ground |
| `--gobar` | `#C9B07A` | road and ground in drawings |

- Type: **Yatra One** for headings, prices and spoken lines; **Mukta** (400/500/700) for body and buttons. Self-hosted with `next/font`, subset to Devanagari, Latin digits and "₹", `font-display: swap`, so the first screen shows in the system font and never waits. Prices in large Latin digits (`₹20`), minimum 56 px, shown on the dark price slate as on the landing page. Body Hindi minimum 20 px. No English on the farmer path except digits and "₹".
- Shape and ornament: the landing page's double ink outline on cards and buttons, flat fills, no shadows, no gradients; the sawtooth triangle border as a divider, used at most once per screen.
- Art: original inline SVG in the Mithila manner (double contour line, flat natural-pigment fills), with the same characters as the landing page's road: the farmer, the cart, the mandi gate, the buyer. Characters appear on the welcome screen, the story, the empty and error states and the microphone explainer. Keep it as SVG.
- Contrast: text is `--kajal` on `--haldi` or `--chuna`, or `--haldi`/`--chuna` on `--kajal`. Never `--sindoor` text on `--haldi`. Check every pair at 4.5:1.
- Photos: real crop photographs, square, consistent crop and light, in the landing page's stamp frame (source recorded in `ui/content/credits.ts`). No abstract icons for crops.
- Language: village Hindi (भाव, मंडी, क्विंटल, किलो). Have a Samastipur speaker read every string aloud before it ships.

## First visit (onboarding)

Evidence and sources: `RESEARCH.md` §11. The rule behind every step: **the farmer hears one real price, by one tap, before the app asks for anything**, including the microphone.

| Step | What happens | Why |
|---|---|---|
| 1. Arrive | The link or QR code carries the village (`/app?v=malti`); without it the village is Malti. Nobody is asked where they are. Inside an in-app browser that cannot give a microphone, the welcome screen shows one big "Chrome में खोलिए" button | No typing, no location prompt |
| 2. Start | Screen 1. The tap on "शुरू करें" unlocks sound. It does **not** ask for the microphone | A permission prompt before any value loses people |
| 3. Story | Screen 13, first visit only: a spoken animated story of about 20 seconds (25 at most) | A story of a farmer like them worked where instructions did not (18 of 18 against 1 of 17) |
| 4. First price by one tap | Screen 2 in its first-visit state: the voice says "किसी फ़सल की फ़ोटो दबाइए", the crop photos pulse once, the mic is present but quiet. A tap speaks and shows that crop's price | First reward with no speech and no prompt. Target: first price heard within 40 seconds of opening |
| 5. One guided voice turn | On that first price screen the voice says "अब आप बोलकर पूछिए: आज आलू का भाव क्या है?" and the mic pulses. The first mic tap opens screen 14 (the microphone explainer), then the browser's own prompt, then listening | Teaches tap-and-speak with the exact sentence, after trust is earned |
| 6. Misses | First miss: the app takes the blame ("मुझसे सुनने में ग़लती हुई"), shows the example sentence again and offers the crop photos. Silence: it offers help. It never repeats the same prompt twice | New users need two or three tries and blame themselves |

**Story script (rewritten in everyday Hindi, D43; a Samastipur speaker must read it aloud and women must be among the testers before the field trial). The phone speaks in the app's voice; the farmer's line is in his own, male voice:**
1. Scene, a farmer holding a phone: "नमस्ते जी! अब भाव जानने के लिए मंडी तक नहीं जाना पड़ेगा. मैं आपको रोज़ का मंडी भाव बताऊँगी."
2. Scene, a thumb pressing the red button, the ring pulsing: "बस लाल बटन दबाइए और पूछिए," and the farmer: "आज परवल का भाव क्या है?"
3. Scene, the price appearing on the screen: "मैं भाव बताऊँगी, साथ में मंडी का नाम और तारीख़ भी."
4. Scene, a buyer on a phone call, the farmer's phone ringing: "जल्द ही आप बोलकर माल भी बेच पाएँगे, ख़रीदार ख़ुद फ़ोन करेंगे. यह मुफ़्त है, और फ़ोन को कोई नुक़सान नहीं होगा. हम कभी OTP, बैंक या आधार की जानकारी नहीं माँगते."

Story rules (D40, replacing the four still scenes of D30): the story is one tall illustrated road that moves upward through four scenes, in the landing page's art.

- **Characters act it out.** The farmer and the buyer are drawn people who do things: the farmer lifts the phone and presses the button, speaks, hears the price; the buyer picks up his phone and the farmer's phone rings. Each scene has one clear action.
- **Thought and speech bubbles are the subtitles.** Each spoken line appears in a bubble next to the character who says or thinks it, timed to the narration, in Yatra One at 20 px or more. There is no separate caption bar.
- **It plays by itself, and it can be scrolled.** After "शुरू करें" the road advances scene by scene in time with the narration, so a farmer who has never scrolled sees the whole story without touching the screen. A farmer who swipes or scrolls moves between scenes by hand (CSS scroll snap, one scene per screen); the narration jumps to that scene's line. Reaching the end, by either route, goes to the crop tiles.
- **Sound:** one audio file holds the narration with a quiet background bed under it (field and market sounds, at least 15 dB below the voice, no music with words). One file, so the bed and the voice can never drift apart and sound stays behind one unlock.
- **Motion:** CSS and the Web Animations API only, `transform` and `opacity`; no animation library on `/app` (D9). With `prefers-reduced-motion` the scenes are still and change by cross-fade.
- **Honesty:** the price scene shows empty digit boxes or the real price just fetched, never a made-up number.
- **Limits:** 25 seconds at most; a large "आगे ▶" button is always visible, so nobody is trapped; the first real price is still heard within 40 seconds of opening. Size: at most 200 KB for the drawings and the audio together, fetched while the welcome screen is showing, then kept by the service worker.
- The same four scenes, with the same characters, are the landing page's visual language, so `/` and `/app` read as one product.

*After launch:* photographs of real farmers, taken with their consent, are added to the scenes in the stamp frame; the script and timing stay the same.

**Device memory (local storage on the phone, no account):** `storySeen`, `firstPriceHeard`, `firstVoiceDone`, the village, and the farmer's number once given. Because phones are shared, these only shorten the path; they never show personal data on the home screen.

**Returning visits:** "शुरू करें" still appears (a browser needs one tap to allow sound), followed by a short greeting ("नमस्ते. फ़सल का भाव पूछिए.") and the normal home screen. No story. If the browser has taken the microphone permission back, screen 14 runs again on the next mic tap. When posting from a phone that remembers a number, the app reads its last four digits and asks "क्या यह अब भी आपका नंबर है?" with हाँ / नहीं.

**Onboarding through a helper (version 1 relies on this; a field practice, not a screen):** one person in the village helps farmers through their first use. The two-to-three minute script: what it is → what it is for → how it works → the farmer does it with their own hands. At most six people per helper and three per phone; a separate session for women. The helper never does the task for the farmer. The app needs no special mode for this: every outcome is spoken aloud, so a farmer can approve what a helper is holding.

## Screens (farmer)

All screens fit one viewport at 360 × 640. No scrolling, no tabs, no hamburger menu.

1. **Welcome** — logo, one button "शुरू करें" (full width, 72 px tall). The tap unlocks audio only; the microphone is not requested here. First visit → screen 13 (story). Later visits → a short spoken greeting, then home.
2. **Home** — mic button centred (132 px circle, red, label "बोलिए" under it); above it one line: "फ़सल का भाव पूछिए". Below: four crop photo tiles (tap = ask that crop's price). Fixed bottom bar, three targets ≥ 64 px: दोबारा सुनिए (a drawn circular-arrow icon, not an emoji) · 🧺 बेचना है · मदद (speaks the help line; no phone number until there is a helper to call, D39). Top right, one button ≥ 56 px: "▶ कैसे चलता है" replays the story on any visit. First-visit state: see "First visit", step 4.
3. **Listening** — mic expands; a ring scales with real input level; a sample sentence fades in ("जैसे: आज परवल का भाव क्या है?"). Stops on 1.2 s of silence or at 15 s (until the farmer's first successful voice turn: 2 s of silence, and an 8-second wait for speech to begin). A ✕ cancels.
4. **Thinking** — earcon + "सुन लिया…"; the heard crop's photo appears as soon as the transcript is back. Never a blank spinner.
5. **Price answer** — crop photo, `₹20 किलो` huge, then market · date ("आज" / "कल" / "3 दिन पहले") · source in one line; the audio plays automatically. Three next-step buttons: "कहाँ बेचूँ?" · "बेचना है" · "दूसरी फ़सल".
6. **Quantity** (when needed) — "कितना?" with voice or four big chips (1, 2, 5, 10 क्विंटल) and a numeric keypad.
7. **Compare** — up to three rows, best first in red: market name, distance, **money in hand** in big digits, and a small line "भाड़ा ₹150 घटाकर". The spoken answer names only the best and the difference. Button: "यहीं बेचना है".
8. **Confirm listing** — the listing read back as a card (photo, quantity, village); two huge buttons ✅ हाँ / ❌ नहीं. Voice "हाँ/नहीं" also works.
9. **Phone number** — first the agreement step: the voice explains why the number is needed and that nothing bad can happen (wording in `05`), with one large tick box (≥ 72 px, unticked) and the line "ठीक है, मेरा नंबर ख़रीदार को दिखाइए". The keypad appears only after the farmer ticks the box; the tick is recorded. Then: numeric keypad only, digits read back in pairs.
10. **Posted** — success sound, "आपका माल दर्ज हो गया", how many approved buyers can see it ("आपका माल 3 ख़रीदारों को दिख रहा है"; if none yet, it says so plainly) and what happens next: "ख़रीदार आपको फ़ोन करेंगे." Once a buyer is interested, the next visit shows that buyer's card (name, town, ✔ approved badge).
11. **Did not understand** — after one miss: "समझ नहीं आया. फ़सल चुनिए:" with the crop tiles. Never a second "please repeat".
12. **Mic blocked / offline** — tap-only mode with the same cards; a helper-call button.
13. **Story** (first visit, and on "▶ कैसे चलता है") — the scrolling illustrated story (four scenes, characters with speech bubbles, narration with a background bed) of about 20 seconds; "आगे ▶" always visible. Script and rules under "First visit".
14. **Microphone explainer** (before the browser's prompt, on the first mic tap and whenever permission has been withdrawn) — a picture of the browser's prompt with its allow button marked, the voice saying "अब फ़ोन पूछेगा कि आवाज़ सुनने दें या नहीं. 'Allow' या 'अनुमति दें' दबाइए.", and one button "ठीक है" that triggers the real prompt. Refused → screen 12.

When the app has just asked a question (quantity, हाँ / नहीं), the mic opens by itself once the app stops speaking and listens for up to 8 seconds; the tap choices stay on screen the whole time.

## States every component must have

idle · listening · working · speaking · error · offline. While the app is speaking the mic is disabled and visibly so. Every button gives feedback within 100 ms (scale 0.97 + short vibration on Android).

## Motion (few, meaningful, cheap)

- Mic ring: `transform: scale()` driven by an `AnalyserNode` level on `requestAnimationFrame`. This is the signature interaction; tune it carefully.
- Screen changes: 180 ms opacity + 8 px translate, ease-out. Cards: 220 ms.
- Numbers: the price counts up over 400 ms once.
- Story: characters move with CSS keyframes and the Web Animations API, started when their scene is on screen; bubbles fade in on the narration's cue times.
- Only `transform` and `opacity` are animated. `prefers-reduced-motion` turns all of it off except the ring.
- No animation library on `/app` (bundle budget, D9). GSAP stays on the landing page `/` only; the app reaches the same look with CSS.

## Responsiveness (every route works on phone, tablet and desktop)

| Width | `/app` (farmer) |
|---|---|
| 320–599 px | The app, full screen, no scrolling inside a screen. Designed here first. |
| 600–1023 px (tablet) | The same single column, 520 px wide, with larger type and tiles; the frieze art fills the sides. In landscape the mic and the answer card sit side by side. |
| ≥ 1024 px (desktop) | Two panes: the left pane shows the frieze and the current scene or character; the right pane is the app column (480 px). Works with mouse and keyboard: every control is focusable, Space or Enter presses the mic. |

| Width | `/`, `/faq`, `/buyer`, `/admin` |
|---|---|
| phone | Landing: the tiers in `10`. Buyer and admin: cards in one column, no table wider than the screen. |
| tablet | Landing: tablet tier in `10`. Buyer and admin: two columns of cards or a compact table. |
| desktop | Landing: desktop tiers in `10`. Buyer board: table of listings. Admin: approvals beside the turn trace. |

Rules: no horizontal scrolling at any width from 320 px up; use `dvh` units and safe-area insets; test at 360 × 640, 768 × 1024, 1024 × 768, 1280 × 720 and 1440 × 900, and in landscape on a phone. The farmer path stays the priority: nothing added for wide screens may load on a phone.

## The admin screen `/admin` (the team's real operations view; also what makes the pitch memorable)

Admin role only, because traces contain what farmers said. Two parts. **Buyers:** the buyers waiting for approval, each with an Approve button. **Trace:** the most recent turns, newest first, updating live; each turn opens into a timeline —

`🎙 audio 3.2 s` → `transcript "आज परवल का भाव क्या है"` → `understood: ask price · crop परवल (rule match)` → `price lookup: Samastipur · ₹2,000/qtl · 13 Nov · Agmarknet` → `reply template #price` → `speech cached ✓` — each with its milliseconds and a running total. At the presentation the farmer app runs on a phone and `/admin` on the laptop beside it. There is no vendor toggle and no recorded-sample button: the speech vendor is fixed in code after the Phase 4 measurement, and the comparison is shown in the evaluation results.

English labels are fine here; this view is for the team.

## Accessibility and trust

- Contrast ≥ 4.5:1 for text, ≥ 3:1 for large digits and outlines; targets ≥ 56 px, mic 132 px.
- Every spoken answer is also on screen and every on-screen answer can be replayed.
- Every price shows and speaks its market, date and source. Stale prices (older than 3 days) say so.
- `lang="hi"`; buttons have Hindi `aria-label`s.

## Skills to load for UI work (required, not optional)

The landing design was made with these skills, and the app must be built with the same set (`design/landing2/barah-kilometre.notes.md` lists what each one contributed). Invoke each with the Skill tool before the work it covers; reading this list is not loading the skill. The docs still win: tell each skill that the direction is fixed and it is here to build and check it, not to propose a new look.

| When | Skills |
|---|---|
| Before any screen is designed or restyled | `skill-router` first (it loads the hidden skills), then `frontend-design` and `design-taste-frontend` |
| Layout on phones, tablets and desktop | `mobile-native` (through `skill-router`), `frontend-ui-engineering` |
| The story, the mic ring, button feedback, transitions | `animate` and `animation-performance` (through `skill-router`), `emil-design-eng` |
| Before showing screenshots or calling a UI task done | `interface-review` (through `skill-router`) and `ui-ux-pro-max` for targets, focus, contrast and reduced motion |
| Size and speed | `web-perf` |
| Looking at the result | `run`, at 360 × 640, 768 × 1024 and 1440 × 900 |
| Landing page only | `gsap-core`, `gsap-timeline`, `gsap-react`, `gsap-scrolltrigger`, `gsap-performance` |

Every report on UI work ends with a line "Skills loaded:" naming each skill invoked and one thing taken from it. A UI task whose report has no such line is not done.
