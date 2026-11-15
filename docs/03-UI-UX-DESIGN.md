# 03 · UI and UX design

The user is a farmer who may not read, on a slow phone, possibly in sunlight, possibly holding the phone for someone else. The design goal is not "beautiful dashboard"; it is **one obvious action per screen, confirmed by sound**. Beauty comes from restraint, big type, real crop photos and one well-made motion: the mic that breathes with the farmer's voice.

Evidence behind these rules is in `RESEARCH.md` §8 (fifteen design rules). Follow those rules; this doc turns them into a spec.

## Identity (same family as the deck, so video, deck and app look like one product)

| Token | Value | Use |
|---|---|---|
| `--paper` | `#F1EBDA` | page background |
| `--ink` | `#2A211A` | text, lines |
| `--red` | `#B5301A` | the mic, the best option, brand |
| `--green` | `#2F6B3A` | "yes", verified, listening-confirmed (used sparingly) |
| `--card` | `#FBF8F0` | answer cards |
| `--muted` | `#6B625A` | secondary text (never below 4.5:1 contrast) |

- Type: **Anek Devanagari** (variable, self-hosted, subset to Devanagari + Latin digits) for headings and numbers; system Devanagari (Noto) for body. Prices in large Latin digits (`₹20`), minimum 56 px. Body Hindi minimum 20 px. No English on the farmer path except digits and "₹".
- Shape: square corners or 4 px radius, 2 px ink outlines, no shadows, no gradients. A faint survey-grid background at low opacity on the home screen only.
- Photos: real crop photographs, square, consistent crop and light (shoot or source under a free licence; record the source in `ui/content/credits.ts`). No abstract icons for crops.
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

**Story script (draft; a Samastipur speaker must read it aloud and women must be among the testers before it ships):**
1. Scene, a farmer holding a phone: "नमस्ते. यह बोलकर बेचें है. यह सब्ज़ी का मंडी भाव बताता है और माल बेचने में मदद करता है."
2. Scene, a thumb pressing the red button, the ring pulsing: "बटन दबाइए और पूछिए: आज परवल का भाव क्या है?"
3. Scene, the price appearing on the screen: "फ़ोन आपको मंडी का भाव बताएगा, मंडी के नाम और तारीख़ के साथ."
4. Scene, a buyer on a phone call, the farmer's phone ringing: "बेचना हो तो बोलिए, ख़रीदार आपको फ़ोन करेंगे. यह मुफ़्त है. इससे फ़ोन में कुछ ख़राब नहीं होगा. हम कभी OTP, बैंक या आधार की जानकारी नहीं माँगते."

Story rules for version 1: four animated drawn scenes and one audio file, not video and not photographs (D30). The drawings are inline SVG in the app's own look (ink outlines on paper, the red button exactly as it appears on the home screen), with recognisable people, phone and vegetables, not abstract icons. Motion is CSS only, `transform` and `opacity`, one simple movement per scene (the thumb presses, the ring pulses, the price counts up, the phone rings); no animation library, and with `prefers-reduced-motion` the scenes are shown still. The screen in scenes 2 and 3 is drawn from the real home and price screens, so what the farmer sees next matches. A large "आगे ▶" button is always there, so nobody is trapped. Size: at most 150 KB in total, fetched while the welcome screen is showing, then kept by the service worker. *After launch:* once farmers are using the app, replace the drawings with real photographs of them, taken with their consent; the script, timing and screen stay the same.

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
13. **Story** (first visit, and on "▶ कैसे चलता है") — four animated drawn scenes with a spoken story of about 20 seconds; "आगे ▶" always visible. Script and rules under "First visit".
14. **Microphone explainer** (before the browser's prompt, on the first mic tap and whenever permission has been withdrawn) — a picture of the browser's prompt with its allow button marked, the voice saying "अब फ़ोन पूछेगा कि आवाज़ सुनने दें या नहीं. 'Allow' या 'अनुमति दें' दबाइए.", and one button "ठीक है" that triggers the real prompt. Refused → screen 12.

When the app has just asked a question (quantity, हाँ / नहीं), the mic opens by itself once the app stops speaking and listens for up to 8 seconds; the tap choices stay on screen the whole time.

## States every component must have

idle · listening · working · speaking · error · offline. While the app is speaking the mic is disabled and visibly so. Every button gives feedback within 100 ms (scale 0.97 + short vibration on Android).

## Motion (few, meaningful, cheap)

- Mic ring: `transform: scale()` driven by an `AnalyserNode` level on `requestAnimationFrame`. This is the signature interaction; tune it carefully.
- Screen changes: 180 ms opacity + 8 px translate, ease-out. Cards: 220 ms.
- Numbers: the price counts up over 400 ms once.
- Only `transform` and `opacity` are animated. `prefers-reduced-motion` turns all of it off except the ring.
- Use CSS and the Web Animations API on the farmer path. No animation library there (bundle budget). GSAP is allowed on the landing page `/` only.
- The landing page `/` has its own approved identity and motion, specified in `10-LANDING-PAGE.md`. Nothing in this doc's tokens applies to it, and none of its tokens apply to the app.

## Responsiveness

| Width | Layout |
|---|---|
| 320–480 px | The app, full screen. Designed here first. |
| 481–1023 px | Same app centred in a 420 px column on the paper background. |
| ≥ 1024 px (`/admin` and `/buyer`) | Admin: buyer approvals and the turn trace. Buyer board: table of listings. `/app` on desktop redirects nowhere; it shows the centred column. |

Use `dvh` units, safe-area insets, and test in landscape (lock the layout to a centred column).

## The admin screen `/admin` (the team's real operations view; also what makes the pitch memorable)

Admin role only, because traces contain what farmers said. Two parts. **Buyers:** the buyers waiting for approval, each with an Approve button. **Trace:** the most recent turns, newest first, updating live; each turn opens into a timeline —

`🎙 audio 3.2 s` → `transcript "आज परवल का भाव क्या है"` → `understood: ask price · crop परवल (rule match)` → `price lookup: Samastipur · ₹2,000/qtl · 13 Nov · Agmarknet` → `reply template #price` → `speech cached ✓` — each with its milliseconds and a running total. At the presentation the farmer app runs on a phone and `/admin` on the laptop beside it. There is no vendor toggle and no recorded-sample button: the speech vendor is fixed in code after the Phase 4 measurement, and the comparison is shown in the evaluation results.

English labels are fine here; this view is for the team.

## Accessibility and trust

- Contrast ≥ 4.5:1 for text, ≥ 3:1 for large digits and outlines; targets ≥ 56 px, mic 132 px.
- Every spoken answer is also on screen and every on-screen answer can be replayed.
- Every price shows and speaks its market, date and source. Stale prices (older than 3 days) say so.
- `lang="hi"`; buttons have Hindi `aria-label`s.

## Skills to load while building the UI (in this order)

1. `frontend-design` at the start of Phase 1 UI work, with this doc as the brief (the direction is already chosen; do not ask it for new directions).
2. `emil-design-eng` when polishing the mic ring, button feedback and transitions.
3. `ui-ux-pro-max` for the accessibility and touch-target review at the end of Phase 3.
4. `web-perf` in Phase 4 for the bundle and Core Web Vitals check on a throttled profile.
5. `run` after every UI change to see it in a real browser at 360 px.
