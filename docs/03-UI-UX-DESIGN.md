# 03 · UI and UX design

The user is a farmer who may not read, on a slow phone, possibly in sunlight, possibly holding the phone for someone else. The design goal is not "beautiful dashboard"; it is **one obvious action per screen, confirmed by sound**. Beauty comes from restraint, big type, real crop photos and one well-made motion: the mic that breathes with the farmer's voice. Since D47 the app is shaped as a call with the AI agent; `13-APP-CALL-DESIGN.md` holds the decisions behind this section and the before/after wording table.

Evidence behind these rules is in `RESEARCH.md` §8 (fifteen design rules). Follow those rules; this doc turns them into a spec.

## Identity (the landing page's grain identity, as a call with the AI agent: D47)

The farmer app takes the landing page's D44 identity (`10-LANDING-PAGE.md`) and is shaped as a call with SpeakYield's AI agent (`13-APP-CALL-DESIGN.md`, reference `design/app-call/call.html`). The Mithila drawings, the stamp frames and the frieze of D40 are retired on `/app`.

| Token | Value | Use in the app |
|---|---|---|
| `--tarp` | `#1657D9` (shade `#0E3FA8`) | the ground of every screen: a CSS cloth with a grommet hem, no image |
| `--maize` | `#FFC42E` → `#F28C1B`, tip `#FFF3D1` | the farmer's own cards, crop photo rings, the main button, the listening ring, the price's grain |
| `--navy` | `#0A2A73` | text on white and maize; the price slate |
| `--chilli` | `#E8372C` | voice only: the mic, the voice bars, the listening dot; never text |
| `--paper` | `#FFFFFF` | the agent's cards |
| `--on-tarp-soft` | `#D6E2FF` | small text on the tarp |

- Type: **Bakbak One** for the agent's name, the start word and the price; **Akshar** (500, 700) for everything else. Self-hosted with `next/font`, subset to the product's Hindi, Latin digits and "₹" (46 KB for the three files), `font-display: swap`. Prices in large Latin digits (`₹24`), written in maize grain on the navy slate. Card text 20 px.
- Shape: the call head (the agent's face, "AI एजेंट", one status word), what each side said as cards (the agent's white on the left, the farmer's maize on the right, no "X ने कहा" labels), call controls at the bottom (a side control, the 132 px mic, a side control). Flat fills, one small drop under cards.
- People: drawn face circles (the farmer, the buyer) in the story's deal scene; consented photographs replace them after launch.
- Contrast: white on tarp 6.2:1 (4.8:1 at the cloth's lightest spot); navy on maize 8.3:1; navy on white about 13:1; `--on-tarp-soft` on tarp 4.8:1; maize on tarp 3.9:1, so maize text on the tarp is large text only.
- Photos: real crop photographs in a round maize ring (source recorded in `ui/content/credits.ts`). No abstract icons for crops.
- Language: village Hindi (भाव, मंडी, क्विंटल, किलो, माल), "।" at the end of a sentence. Latin letters on screen: digits, ₹, AI, OTP and the browser's own word "Allow". Have a Samastipur speaker read every string aloud before it ships.
- **Button words:** one or two short words with an icon, measured to fit at 320 px and never wrapping (`13`, "Button words"): फिर सुनें, कैसे?, फ़सलें, बंद, मदद, वापस, and under the mic बोलिए / हो गया / रुकिए… / सुनिए…. Sentences (examples, help, errors) go in cards, which wrap.

## First visit (onboarding)

Evidence and sources: `RESEARCH.md` §11. The rule behind every step: **the farmer hears one real price, by one tap, before the app asks for anything**, including the microphone.

| Step | What happens | Why |
|---|---|---|
| 1. Arrive | The link or QR code carries the village (`/app?v=malti`); without it the village is Malti. Nobody is asked where they are. Inside an in-app browser that cannot give a microphone, the welcome screen shows one big "Chrome में खोलिए" button | No typing, no location prompt |
| 2. Start | Screen 1. The tap on "शुरू करें" unlocks sound. It does **not** ask for the microphone | A permission prompt before any value loses people |
| 3. Story | Screen 13, first visit only: a spoken story of five call screens, about 23 seconds (25 at most) | A story of a farmer like them worked where instructions did not (18 of 18 against 1 of 17) |
| 4. First price by one tap | Screen 2 in its first-visit state: the voice says "किसी फ़सल की फ़ोटो दबाइए", the crop photos pulse once, the mic is present but quiet. A tap speaks and shows that crop's price | First reward with no speech and no prompt. Target: first price heard within 40 seconds of opening |
| 5. One guided voice turn | On that first price screen the voice says "अब आप बोलकर पूछिए: आज आलू का भाव क्या है?" and the mic pulses. The first mic tap opens screen 14 (the microphone explainer), then the browser's own prompt, then listening | Teaches tap-and-speak with the exact sentence, after trust is earned |
| 6. Misses | First miss: the app takes the blame ("मुझसे सुनने में ग़लती हुई"), shows the example sentence again and offers the crop photos. Silence: it offers help. It never repeats the same prompt twice | New users need two or three tries and blame themselves |

**Story script (D47, checked for sense and natural speech in `13`; a Samastipur speaker must read it aloud and women must be among the testers before the field trial). The agent speaks in the app's voice (a woman's); the farmer's lines are in his own, male voice. Scenes 1–4 show the vision; scene 5 says what works today:**
1. The agent, its face with dotted rings: "नमस्ते! मैं आपकी AI एजेंट हूँ। बोलकर पूछिए।"
2. Every nearby mandi's price: the farmer, "आज फूलगोभी का भाव क्या है?"; the agent, "आस-पास की हर मंडी का भाव, अभी बताती हूँ।", over three mandi rows with empty digit boxes.
3. The deal, three faces on the call (आप, AI एजेंट और ख़रीदार; "जाँचा-परखा ख़रीदार ✓"): the agent, "ख़रीदार से भी यहीं बात करा देती हूँ। भाव तय कर लीजिए।"; the farmer, "ठीक है, सौदा पक्का।", and a "सौदा पक्का ✓" stamp.
4. Pickup, a truck leaving the farmer's house: "अब गाड़ी घर से ही माल उठा लेगी।"
5. Today, the crop photos rising: "फ़िलहाल भाव पूछिए। बेचने की सुविधा आपके इलाक़े में आते ही यहीं मिलेगी।" and "इसका कोई पैसा नहीं लगता। हम OTP, बैंक या आधार कभी नहीं माँगते।"

Story rules (D47, replacing D40's drawn road):

- **Each scene is a call screen.** The call head (the agent, or the three on the call in scene 3), the lines as cards, and one picture: the agent's face, the mandi rows, the deal stamp, the truck, the crops. The pictures are not controls; the one action is "आगे ▶", which reads "भाव पूछिए ▶" on scene 5.
- **The cards are the subtitles.** Each line appears as its speaker's card when it is spoken, and the card being spoken is ringed. Card text is 20 px. The status word in the head follows who is speaking (बोल रही है / सुन रही है).
- **It plays by itself, and it can be scrolled.** After "शुरू करें" the road advances scene by scene in time with the narration, so a farmer who has never scrolled sees the whole story without touching the screen. A farmer who swipes or scrolls moves between scenes by hand (CSS scroll snap, one scene per screen); the narration jumps to that scene's line. Reaching the end, by either route, goes to the crop chips.
- **Sound:** one audio file holds the narration with a quiet background bed under it (at least 15 dB below the voice, no music with words). A recording made for other lines is never played under new ones: the story then runs silently on its timer. Scenes 2–3 are also the landing page's mic clip, with English subtitles.
- **Motion:** CSS only, `transform` and `opacity`; no animation library on `/app` (D9). With `prefers-reduced-motion` the scenes are still and change by cross-fade.
- **Honesty:** the price scene shows empty digit boxes and blank mandi names, never a made-up number or place. Selling, the buyer on the call and pickup are shown as the vision; scene 5 says plainly what works today.
- **Limits:** 25 seconds at most; "आगे ▶" is always visible, so nobody is trapped; the first real price is still heard within 40 seconds of opening.

*After launch:* photographs of real farmers, taken with their consent, replace the drawn faces; the script and timing stay the same.

**Device memory (local storage on the phone, no account):** `storySeen`, `firstPriceHeard`, `firstVoiceDone`, the village, and the farmer's number once given. Because phones are shared, these only shorten the path; they never show personal data on the home screen.

**Returning visits:** "शुरू करें" still appears (a browser needs one tap to allow sound), followed by a short greeting ("नमस्ते! किस फ़सल का भाव बताऊँ?") and the normal home screen. No story. If the browser has taken the microphone permission back, screen 14 runs again on the next mic tap. When posting from a phone that remembers a number, the app reads its last four digits and asks "क्या यह अब भी आपका नंबर है?" with हाँ / नहीं.

**Onboarding through a helper (version 1 relies on this; a field practice, not a screen):** one person in the village helps farmers through their first use. The two-to-three minute script: what it is → what it is for → how it works → the farmer does it with their own hands. At most six people per helper and three per phone; a separate session for women. The helper never does the task for the farmer. The app needs no special mode for this: every outcome is spoken aloud, so a farmer can approve what a helper is holding.

## Screens (farmer)

All screens fit one viewport at 360 × 640. No scrolling, no tabs, no hamburger menu.

1. **Welcome** — like an incoming call: the agent's face with dotted maize rings, "बोलकर बेचें" in grain, one line "AI एजेंट से बोलकर आज का मंडी भाव पूछिए।", and one button "शुरू करें" (full width, 72 px tall). A tap on the button or the face unlocks audio only; the microphone is not requested here. First visit → screen 13 (story). Later visits → a short spoken greeting, then home.
2. **Home** — the call head (the agent, its status, मदद ≥ 56 px); the agent's card with the greeting; "या फ़सल की फ़ोटो दबाइए:" and four crop chips right under it (tap = ask that crop's price); the call controls at the bottom: ↻ फिर सुनें · the mic (132 px, red, "बोलिए") · ▶ कैसे? (replays the story on any visit). First-visit state: see "First visit", step 4.
3. **Listening** — status "सुन रही है"; the farmer's card "आप बोल रहे हैं…"; a see-through card "ऐसे पूछिए: आज परवल का भाव क्या है? फिर रुक जाइए।"; a dotted maize ring scales with the real input level; the mic reads "हो गया" (a tap ends); ✕ बंद cancels. Stops on 1.2 s of silence or at 15 s (until the farmer's first successful voice turn: 2 s of silence, and an 8-second wait for speech to begin).
4. **Thinking** — earcon; status "सुन लिया…" after speech or "भाव देख रही है…" after a tap; the farmer's card shows the question ("फूलगोभी का भाव?" at once after a tap). Never a blank spinner.
5. **Price answer** — the farmer's card (what was heard, or the tapped crop's question), then the agent's answer as a navy slate: the crop photo and name with voice bars while it speaks, `₹24 किलो` in grain, "₹2,400 क्विंटल" under it, then market · date in words ("15 नवंबर (2 दिन पहले)") · source, each with a drawn mark; the audio plays automatically. An old price says so on its own line. Controls: ↻ फिर सुनें · the mic · फ़सलें (the server's next step, shown by its own short word).
6. **Quantity** (when needed) — "कितना?" with voice or four big chips (1, 2, 5, 10 क्विंटल) and a numeric keypad.
7. **Compare** — up to three rows, best first in red: market name, distance, **money in hand** in big digits, and a small line "भाड़ा ₹150 घटाकर". The spoken answer names only the best and the difference. Button: "यहीं बेचना है".
8. **Confirm listing** — the listing read back as a card (photo, quantity, village); two huge buttons ✅ हाँ / ❌ नहीं. Voice "हाँ/नहीं" also works.
9. **Phone number** — first the agreement step: the voice explains why the number is needed and that nothing bad can happen (wording in `05`), with one large tick box (≥ 72 px, unticked) and the line "ठीक है, मेरा नंबर ख़रीदार को दिखाइए". The keypad appears only after the farmer ticks the box; the tick is recorded. Then: numeric keypad only, digits read back in pairs.
10. **Posted** — success sound, "आपका माल दर्ज हो गया", how many approved buyers can see it ("आपका माल 3 ख़रीदारों को दिख रहा है"; if none yet, it says so plainly) and what happens next: "ख़रीदार आपको फ़ोन करेंगे." Once a buyer is interested, the next visit shows that buyer's card (name, town, ✔ approved badge).
11. **Did not understand** — the agent's card "समझ नहीं आया. फ़सल चुनिए:" with a question mark, and every crop as a chip. Never a second "please repeat".
12. **Mic blocked / offline** — tap-only mode: the agent's card says why, every crop as a chip, controls ↻ फिर सुनें and ▶ कैसे?; a helper-call button once there is a helper.
13. **Story** (first visit, and on ▶ कैसे?) — five call screens on one road, cards as subtitles, narration with a background bed, about 23 seconds; "आगे ▶" always visible. Script and rules under "First visit".
14. **Microphone explainer** (before the browser's prompt, on the first mic tap and whenever permission has been withdrawn) — the agent's card "अब फ़ोन पूछेगा कि आवाज़ सुनने दें या नहीं। 'Allow' या 'अनुमति दें' दबाइए।", a drawn browser prompt with its allow button ringed in red, and one button "ठीक है" that triggers the real prompt. Refused → screen 12.

When the app has just asked a question (quantity, हाँ / नहीं), the mic opens by itself once the app stops speaking and listens for up to 8 seconds; the tap choices stay on screen the whole time.

## States every component must have

idle · listening · working · speaking · error · offline. While the app is speaking the mic is disabled and visibly so. Every button gives feedback within 100 ms (scale 0.97 + short vibration on Android).

## Motion (few, meaningful, cheap)

- Mic ring: a dotted maize ring, `transform: scale()` driven by an `AnalyserNode` level on `requestAnimationFrame`. This is the signature interaction; tune it carefully.
- Screen changes: 180 ms opacity + 8 px translate, ease-out. Cards: 220 ms.
- Numbers: the price counts up over 400 ms once.
- Story: cards fade in on the narration's cue times; the mandi rows, the deal stamp, the truck and the crop photos move with CSS transitions started by the scene's cue classes.
- Only `transform` and `opacity` are animated. `prefers-reduced-motion` turns all of it off except the ring.
- No animation library on `/app` (bundle budget, D9). GSAP stays on the landing page `/` only; the app reaches the same look with CSS.

## Responsiveness (every route works on phone, tablet and desktop)

| Width | `/app` (farmer) |
|---|---|
| 320–599 px | The app, full screen, no scrolling inside a screen. Designed here first. |
| 600–1023 px (tablet) | The same single column, 520 px wide, on the tarp. A phone on its side (500 px tall or less) keeps the whole width: what was said on the left, the controls on the right. |
| ≥ 1024 px (desktop) | Two panes: the left pane shows "बोलकर बेचें" in grain and the agent's face, large, with the same status word as the call head; the right pane is the app column (480 px). Works with mouse and keyboard: every control is focusable, Space or Enter presses the mic. |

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
