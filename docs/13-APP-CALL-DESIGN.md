# 13 · Farmer app: a call with the AI agent (plan, D47)

Chosen by the founder on 17 Nov 2026 from three directions (`../design-demos/app-v1/`, direction C, `call.html`). Decision on the story, same day: it shows the vision, then says plainly what works today. This file is the plan. Once the work is built, its rules move into `03-UI-UX-DESIGN.md`, and this file stays as the record, as `10` does for the landing page.

## The idea

`/app` looks and works like a phone call with SpeakYield's AI agent:
- **Top:** the agent's face and what it is doing.
- **Middle:** what each side said, as cards.
- **Bottom:** the call controls, with the red mic in the middle.

This is the landing page's "one call, deal done" turned into the working app. The same shape carries over to the real phone line (D26), and later to a buyer joining the call.

## Look (the landing page's D44 identity, no 3D)

| Token | Value | Use on `/app` |
|---|---|---|
| tarp | `#1657D9`, shade `#0E3FA8`; a CSS cloth (weave, seams, grommet hem), no image | the ground of every screen |
| maize | `#FFC42E` → `#F28C1B`, tip `#FFF3D1` | the farmer's own cards, the rings around crop photos, "शुरू करें", the listening ring |
| navy | `#0A2A73` | text on white and maize, the avatar's ground |
| chilli | `#E8372C` | voice only: the mic and the play button on an answer (GSMA: one colour means voice) |
| white | `#FFFFFF` | the agent's cards |

- **Type:** Bakbak One for the start word, the agent's name and the price. Akshar 500/700 for everything else. These are the same subset files the landing page uses. Yatra One and Mukta leave the repo, and the fonts on `/app` drop from 80 KB to 47 KB.
- **Grain:** the start word and the price are written in maize grain (CSS dots clipped to the text). This is the landing page's signature, with no canvas.
- **Contrast:**
  - White on tarp: 6.2:1.
  - Navy on maize: 8.3:1.
  - Navy on white: about 13:1.
  - Maize on tarp: 3.9:1, so maize text on tarp is used for large text only (24 px bold or more).
- **Latin letters on screen:** digits, ₹, AI, OTP, and the browser's own word "Allow". Nothing else.
- **Retired on `/app`:**
  - Mithila drawings, stamp frames and double ink outlines.
  - The frieze on wide screens.

  People appear as drawn face circles (the farmer, the buyer) until consented photographs replace them (`03`, "After launch").

## The story (first visit, and the "कैसे?" control)

The story has five scenes and runs about 23 seconds; the 25-second cap stays.
- **Scenes 1–4:** the vision, as on the landing page.
- **Scene 5:** what works today. It hands straight over to the first price.

There are two voices, as in D43: the app's (the AI, a woman's voice) and the farmer's (a man's voice).

| Scene | Picture (a call screen, not a drawing) | Hindi (spoken and shown) | English (landing page subtitles) |
|---|---|---|---|
| 1 · The agent | The agent's avatar, large, with the dotted maize ring. Status: "बोल रही है". | AI: "नमस्ते! मैं आपकी AI एजेंट हूँ। बोलकर पूछिए।" | "Hello! I'm your AI agent. Just ask out loud." |
| 2 · Every mandi's price | The farmer's card (maize), then the agent's card with three mandi rows. Each row has empty digit boxes, no names and no numbers (rule 4). | आप: "आज फूलगोभी का भाव क्या है?"<br>AI: "आस-पास की हर मंडी का भाव, अभी बताती हूँ।" | "What's the price of cauliflower today?"<br>"Let me tell you the price at every mandi near you." |
| 3 · The deal | Three faces: "आप, AI एजेंट और ख़रीदार", and the buyer marked "जाँचा-परखा ख़रीदार ✓". A "सौदा पक्का ✓" stamp lands on the farmer's line. | AI: "ख़रीदार से भी यहीं बात करा देती हूँ। भाव तय कर लीजिए।"<br>आप: "ठीक है, सौदा पक्का।" | "I'll connect you to the buyer right here. Settle the price together."<br>"All right, it's a deal." |
| 4 · Pickup | A pickup truck drives away from the house (CSS transform). | AI: "अब गाड़ी घर से ही माल उठा लेगी।" | "Now a truck will collect the crop from your home." |
| 5 · आज | The home screen's crop photos rise into view. | AI: "फ़िलहाल भाव पूछिए। बेचने की सुविधा आपके इलाक़े में आते ही यहीं मिलेगी।"<br>AI: "इसका कोई पैसा नहीं लगता। हम OTP, बैंक या आधार कभी नहीं माँगते।" | "For now, ask for prices. Selling will appear right here as soon as it reaches your area."<br>"It costs nothing. We never ask for an OTP, bank details or Aadhaar." |

**Why each line reads the way it does.** Each line was checked for meaning and for how it sounds aloud; the changes from the first draft are:

| Line | First draft | Problem | Now |
|---|---|---|---|
| 1 | "बस बोलिए।" | It never said what to say. | "बोलकर पूछिए।": ask, by speaking. |
| 2 | "पास की हर मंडी का आज का भाव बताती हूँ।" | It sounded like a product description, not a reply. | "आस-पास की हर मंडी का भाव, अभी बताती हूँ।": an answer, as a person gives it. |
| 3 | "मैं ख़रीदार को इसी कॉल पर जोड़ती हूँ।" | "कॉल पर जोड़ना" (a conference call) is not an idea people use, and inside the app there is no call. | "ख़रीदार से भी यहीं बात करा देती हूँ।" (बात करा देना is everyday speech), then "भाव तय कर लीजिए।". The farmer's "सौदा पक्का" now answers something. |
| 4 | "गाड़ी … माल उठा लेती है।" | It read like a rule, not the next step. | "अब गाड़ी घर से ही माल उठा लेगी।": it follows the deal. |
| 5 | "अभी भाव पूछिए। ख़रीदार और गाड़ी, आपके इलाक़े में जुड़ते ही यहीं मिलेंगे।" | "अभी" also means "right now" in scene 2. "ख़रीदार … जुड़ते ही" is abstract. | "फ़िलहाल भाव पूछिए।" (for now), then "बेचने की सुविधा आपके इलाक़े में आते ही यहीं मिलेगी।" This matches the button "भाव पूछिए ▶". |
| 5 | "यह मुफ़्त है।" | Understood, but stiff. | "इसका कोई पैसा नहीं लगता।": how people say it. |

**Words kept on purpose:**
- **माल:** what a farmer calls produce he sells.
- **भाव, मंडी, सौदा पक्का:** everyday words.
- **OTP and आधार:** known from PM-Kisan and banks.
- **AI:** kept for the AI-first framing. Every line around it says what the agent does, so it makes sense even to someone who does not know the word.

When the recording is made, listen for how the voice says "AI" and "OTP". If either is misread, give that line a separate spoken form ("एआई") and keep "AI" on screen.

Rules:
- **Same machinery as today's `Story.tsx`:**
  - It plays by itself.
  - Scroll snap shows one scene per screen.
  - If the farmer scrolls by hand, the narration follows.
  - Under reduced motion, the scenes are still and cross-fade.
- **The pictures are not controls.** The demo's हाँ / नहीं buttons become a stamp. The one action is "आगे ▶", which reads "भाव पूछिए ▶" on scene 5.
- **Every line is spoken and also shown.** The buyer has no line, so there is no third voice.
- **The landing page plays scenes 2–3 from the same audio file**, with new English subtitles. The landing page and the app then tell the same story.
- **The wording is spoken Hindi addressed to the farmer.** "माल उठाना" is everyday mandi usage. The rule from `03` stands: a Samastipur speaker reads it aloud, and women are among the testers, before the field trial.
- **Length:** 73 words. Today's story is 74 words in 22.8 s, so the new one should come to about 23 seconds. If the recording comes out over 25 s, cut "भाव तय कर लीजिए।" first.

## Screens (today → new)

| # | Screen | New form |
|---|---|---|
| 1 | Welcome | Like an incoming call: the agent's avatar with pulsing dotted rings (a tap on it also starts; `start-mic`), "बोलकर बेचें" in grain, one line "AI एजेंट से बोलकर आज का मंडी भाव पूछिए।", and a maize "शुरू करें" 72 px tall. In an in-app browser, "Chrome में खोलिए" takes the button's place. |
| 2 | Home | **Call head:** avatar, "AI एजेंट", the status, and मदद (56 px).<br>**Agent card:** the greeting.<br>**Crops:** "या फ़सल की फ़ोटो दबाइए:" and four crop chips (photo in a maize ring, name below, 88 px tall), right under the agent's question; the free space falls above the controls.<br>**Controls:** ↻ फिर सुनें, the mic (बोलिए), ▶ कैसे? (the story).<br>**First visit:** the agent's card says "किसी फ़सल की फ़ोटो दबाइए", and the chips pulse once. |
| 3 | Listening | Status "सुन रही है". The farmer's card says "आप बोल रहे हैं…". A hint card shows "ऐसे पूछिए: आज परवल का भाव क्या है? फिर रुक जाइए।" The dotted ring scales with the real input level. The mic reads "हो गया": a tap ends, and so does a pause. ✕ बंद on the right cancels. |
| 4 | Thinking | Status "भाव देख रही है…" after a tap, "सुन लिया…" after speech. The farmer's card fills with the transcript as soon as it is back. Earcons as today. |
| 5 | Price answer | **Farmer's card:** the transcript, or "फूलगोभी का भाव?" after a tap.<br>**Agent's card:**<ul><li>red voice bars that move while it speaks (not a control: the demo's 40 px play button was under the 56 px minimum; फिर सुनें replays)</li><li>a small crop photo</li><li>the price in grain, 76 px, on a navy slate (grain on a white card would be too faint)</li><li>"₹24 किलो" with "₹2,400 क्विंटल" under it: both units, from `modalPaisePerQtl`, without the bookish "प्रति"</li><li>the market, marked</li><li>"15 नवंबर (2 दिन पहले)"</li><li>the source</li></ul>The old-price row stays as today.<br>**Controls:** ↻ फिर सुनें, the mic, फ़सलें (opens the crop photos).<br>**No price:** "भाव अभी उपलब्ध नहीं" and its plain line, in the agent's card. |
| 6, 11 | Choose / not understood | The agent's card with `titleHi`, every crop as a chip in two columns, and the mic. |
| 12 | Tap-only | As above, with no mic. The agent's card says why. Controls: ↻ फिर सुनें, ▶ कैसे?. |
| 14 | Mic explainer | The agent's card with its line, a drawn browser prompt with Allow marked, and one button: "ठीक है". |
| – | Messages (no speech, no network, mic blocked) | Agent's cards with a small drawn glyph. No mood drawings. |
| – | Empty (no crops) | The tarp, an agent's card, and "फिर से खोलिए". |

**Status words, one per state (`03`, "States"):** तैयार है, सुन रही है, सुन लिया… / भाव देख रही है…, बोल रही है, नेटवर्क नहीं मिल रहा.

**Changed from the demo:** the call timer ("कॉल पर · 0:08") is dropped. This is not a phone call, and a running timer can make a farmer fear a call charge.

**More changes from the demo, after the wording check:**
- **Buttons get one or two short words; sentences go in the cards.** A label longer than its button breaks the layout: it overflows or wraps. The cards can wrap, so the longer guidance goes there. See "Button words" below.
- **The other fixed phrases were read again** (help, tap a photo, try your voice, mic explainer, no speech, mic blocked, voice down). They are plain and stay as they are.

**Wide screens:**
- **Tablet:** the same column, 520 px wide, on the tarp.
- **Desktop:** the app column (480 px) on the right. The left pane holds the grain slogan and the agent's avatar, large, with its status. Space or Enter presses the mic, as today.

**Motion** (CSS only, no library):
- The ring follows the input level.
- The chips pulse once.
- The price counts up over 400 ms.
- The truck drives in scene 4.
- Cards fade in over 180 ms, moving 8 px.

Under reduced motion, all of it is off except the ring.

## Button words (short, one line, never wrapping)

Measured in Akshar at 360 px wide (17 Nov 2026):
- **Side controls:** a 76 px column under a 64 px round button. Their labels are 18 px and must stay at 64 px or less.
- **Mic label:** a 156 px column, at 19 px bold.
- **Crop chip names:** 76 px chips, at 16 px.

| Button | Label | Width | Instead of (too long) |
|---|---|---|---|
| Replay (↻ icon) | फिर सुनें | 64 px | दोबारा सुनिए (98 px) |
| The story (▶ icon) | कैसे? | 40 px | कैसे चलता है (95 px) |
| Other crop (crop icon) | फ़सलें | 45 px | दूसरी फ़सल (91 px) |
| Cancel listening (✕ icon) | बंद | 24 px | बंद करें |
| Help (head) | मदद | 36 px | |
| Back (head) | वापस | 43 px | |
| Mic, idle | बोलिए | 51 px | |
| Mic, listening | हो गया | 55 px | बोलिए… फिर रुकिए (162 px, wider than its column) |
| Mic, working | रुकिए… | 68 px | भाव देख रहे हैं… (the status line says this) |
| Mic, speaking | सुनिए… | 66 px | |
| Crop chip | फूलगोभी, the longest | 61 px | |
| Wide buttons | शुरू करें · आगे ▶ · भाव पूछिए ▶ · ठीक है · फिर से खोलिए · Chrome में खोलिए | full width | |

Rules:
- Every side control has an icon, and its word names what happens: hear it again, see how it works, the crops, close.
- Words that explain sit in cards, never in buttons: the example question, "फिर रुक जाइए", and why the mic is off.
- Every button has `white-space: nowrap`.
- An e2e check at 320 and 360 px fails if any button's text is wider than its box or runs onto a second line.

## What does not change

- The API, the turn logic and the listening timings.
- The first-visit rules: one tap to a price before the mic; the explainer before the browser's prompt.
- Device memory.
- The fixed phrases and their audio, except two (step 5).
- The `data-testid`s.
- The tap path.
- The market, date and source on every price.

## Build steps (one commit each; nothing is pushed without the founder's word)

1. **Docs:**
   - D47 in `09`.
   - `03` updated: identity, story, screens.
   - CLAUDE.md rule 7: tarp and grain, Bakbak One and Akshar, no Mithila art.
   - `12` §5: the fonts line.
   - `07`: a "Phase 4A · Farmer app as a call" entry with the checks below.
   - The demo copied to `design/app-call/`.
2. **Tokens and fonts:**
   - `tokens.css` takes the D44 tokens.
   - The `/app` layout uses Bakbak One and Akshar, with theme colour `#1657D9` and the title "SpeakYield: आज का मंडी भाव".
   - Yatra One and Mukta are removed, along with their font budget test.
   - The fonts are subset again for the new Hindi.
3. **The call parts:**
   - `CallHead`.
   - `Said` (agent, you, buyer).
   - `CallControls`.
   - `CropChip` (keeps `data-crop`).
   - The grain text.
   - The tarp ground.
   - A shared Hindi date helper, moved out of the landing page's `LiveStep` so `/app` never imports landing code.
4. **The screens above:**
   - `farmer.css` rewritten.
   - The Mithila art deleted: `art/parts.tsx`, `WelcomeArt`, `StateArt`, `EmptyArt`, `PaneArt`, and the drawings in `story/scenes.tsx`.
5. **The story:**
   - `story.ts` with the five scenes.
   - `scenes.tsx` drawing call pictures.
   - "भाव पूछिए ▶" on the last scene.
   - `STORY_EN` rewritten.
   - The landing page's audio segment taken from the cue times of scenes 2–3, in place of the fixed 5.7–12.7 s.
   - Two fixed phrases:
     - The greeting becomes "नमस्ते! किस फ़सल का भाव बताऊँ?". It asks, as the agent does on the home screen.
     - The network message ends "थोड़ी देर बाद फिर कोशिश कीजिए।" in place of "थोड़ी देर में फिर दबाइए", which never said what to press.

   Then run `pnpm tts:pregenerate`. It writes the new audio to blob storage and reads the crop list from the production database, read-only. Then regenerate the landing page's story-loudness file; it gets its own script, because the one that made it is not in the repo.
6. **Tests:**
   - e2e: the story (फूलगोभी, five scenes), the tap path, the layouts.
   - Unit: the two-unit price line and Hindi dates.
   - Fixed audio: 25 s or less, 120 KB or less.
   - The font budgets.
7. **Check:**
   - The `run` skill at 360 × 640, 768 × 1024, 1024 × 768, 1440 × 900, and a phone in landscape.
   - Tap-only, no voice key, the in-app browser, reduced motion.
   - `interface-review`.
   - The landing page's mic still plays scenes 2–3, with matching subtitles.
   - The `/app` bundle has no three.js, GSAP or Clerk.

## Done when

- Every screen fits 360 × 640 with no scrolling (the story excepted), with targets of 56 px or more and the 132 px mic.
- No button label overflows or wraps at 320 or 360 px wide.
- On a first visit, a real price is heard after one tap, within 40 s of opening, and the mic is requested only after the explainer.
- Unit, db and e2e tests pass, lint and typecheck are clean, and CI is green.
- Not checkable from here: a real Android phone in sunlight, and the read-aloud by a Samastipur speaker.

## Out of scope

- **Selling, a buyer on the call, pickup:** the story shows these as the vision; the app does not do them yet.
- **Several mandis' same-day prices in the answer:** these stay on the landing page for now. As a later step, the answer could add them as a second card, because the data already exists (`sameDayPricesForVillageSlug`, D46).
