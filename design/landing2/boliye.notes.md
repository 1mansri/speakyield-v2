# boliye: the page that listens

## Concept
The landing page is voice-first like the app. The first screen is one painted word, बोलिए, and one mic disc; tap it and the letters hang from their headline and stretch with your voice, and what you say (भाव / कहाँ / बेच) takes you to the matching answer.
If there is no mic or no speech recognition, three spoken sentences painted on the wall's blue dado do the same by tap, and the motion runs on a synthetic signal.
The rest is the conversation: each thing the farmer says is the heading, and the evidence (Jay Kishor Singh's words, 89.8%, the three farmers, the money-in-hand example, ₹7.05) arrives as the reply. No nav bar, no card grid, no stat row.

## Palette (village wall paint, Bihar)
- `#E3EAE8` chuna: lime wash whitened with a pinch of neel, the cool white of a village wall (page ground).
- `#1D35AE` neel: washing-blue / ultramarine powder, the blue of the dado band and of painted wall lettering (headline type, bands).
- `#F4C20D` peela: yellow oxide (ramraj / sign-painter's yellow) used on shop shutters and election walls (the mic, sample blocks, primary action).
- `#16210C` overprint ink: the dark green you get where neel and peela cross; used for body text and seen live where the mic disc multiplies over the word.
- `#C9D4DA` thinned neel wash for the quiet footer line on blue.
No red, no cream, no purple, no gradients, no shadows. Edges are roughened with one small SVG displacement filter on static blocks only; wall grain is one tiled SVG noise image.

## Fonts
- Yatra One (Google Fonts): Devanagari display face drawn from Indian Railways sign-painters' lettering; used for everything the farmer or the app says.
- Martel Sans 400/600/800: English text and all numerals (Yatra One's 8 reads like a 4 at size, so figures are set in Martel Sans 800).

## Skills loaded and one thing taken from each
- skill-router: routed to landing-page-design, animate, mobile-native (read from the hidden library).
- landing-page-design: one offer, one primary action ("Open the app") repeated top and bottom; never invent facts, so the sample price is the real ₹20 a kg Jay Kishor Singh reported and is tagged नमूना.
- animate: gate first. Only speech moves (words stamp in as if spoken, bars draw, the mic answers); nothing else fades in. `cubic-bezier(.23,1,.32,1)`, never scale(0).
- mobile-native: `100svh` hero, tap-highlight off, `touch-action: manipulation`, hover gated by `(hover:hover) and (pointer:fine)`, `user-select:none` on controls only, safe-area inset for the floating mic.
- emil-design-eng: press feedback `scale(.97)` at 140 ms on every pressable; level animation writes `transform` on the element itself, not a CSS variable on a parent.
- frontend-design: spend the boldness in one place (the word and the mic); no eyebrow labels, no decorative numbering, palette drawn from the subject's world.
- design-taste-frontend: used as review criteria only (kit pipeline and gate not run): no fade-up per section, no captions under photos, real photographs, equal left and right edges, nothing invented.
- ui-ux-pro-max: all links and buttons at least 48 px tall (measured in headless Chrome at 360 to 1920), contrast above 4.5:1 for every text pair, visible focus rings, `aria-live` status, `aria-pressed` on the mic.
- gsap-core: `gsap.from` so content is visible if the CDN fails; power3.out; reduced motion skips all GSAP.
- gsap-timeline: one intro timeline with position parameters; one paused timeline per spoken sentence so a tap can `restart()` it.
- gsap-scrolltrigger: read, then removed in review. Its rule (no pin, no scrub, play once) is kept, but the once-only triggers are now a small IntersectionObserver so they fire at any window height; only GSAP core is loaded.
- gsap-performance: transform/opacity only, `will-change` only on the letters, rings and words that move, rAF loop runs only while listening, idle ring loop pauses off-screen.
Not loaded: gsap-plugins (SplitText done by hand on whole words to keep Devanagari shaping).

## Known weaknesses
- Not tested on a real phone. On touch devices with speech recognition the page uses recognition only and drives the level from a synthetic signal, because Android often cannot share the mic between a meter and recognition.
- Chrome's speech recognition is a browser service, so the privacy line says the page stores and sends no audio and that the browser's own service makes the words. It does not claim audio never leaves the device when recognition is on.
- hi-IN recognition quality and keyword matching (भाव, कहाँ, बेच) are untested with real voices; a 9 s timeout falls back to the tap sentences.
- Spoken-sentence headings and the "हाँ" start hidden until they are on screen when GSAP is loaded (visible without JS and with reduced motion).
- The app's read-back line (“परवल, पाँच क्विंटल। ठीक है?”) is illustrative wording, not taken from the product.
- "Open the app" and "Join as a buyer" point to `#` as briefed.
- The right half of the Sell conversation is open wall at 1440 and wider.
- Screenshots: `_shots/boliye-d1.png`, `boliye-dlisten.png`, `boliye-dfull.png`, `boliye-m1.png`, `boliye-mlisten.png`, `boliye-m360.png`, `boliye-mfull.png`. `?demo=listen` freezes a listening frame for screenshots.

## Review pass (adversarial review and repair)
Skills loaded: skill-router (routed to interface-review), design-taste-frontend (criteria only), emil-design-eng, ui-ux-pro-max, gsap-performance.
Fixed:
- With JavaScript off the word and the mic stayed invisible (`class="pre"` was in the HTML). The class is now added by script.
- Reveal triggers moved from ScrollTrigger to IntersectionObserver; ScrollTrigger script removed. A tapped sentence no longer stamps twice.
- Phone: the mic now overprints the word as on desktop; at 360x640 all three sentences are in the first screen.
- Compare: the three money strokes run the full width, formula and explanation sit beneath. Ask: reply text aligned to the base of the sample block.
- Farmer names set in Martel Sans (Yatra One's Latin read as a novelty face). Mic label raised from 11.5 px to 13-16 px.
- Removed the line "A higher price further away is not always more money" (the example shown contradicts it).
- Escape stops listening; suspended AudioContext is resumed; permanent will-change removed from words and bars; section padding tightened.
Measured after the fixes at 320, 360, 390, 768, 1024, 1440, 1920: no element past the viewport, no link or button under 48 px, no console errors.
Still untested: real microphone, hi-IN recognition and any physical phone.
Review screenshots: `_shots/boliye-d1-r.png`, `boliye-m1-r.png`, `boliye-m360-r.png`, `boliye-t768-r.png`, `boliye-dlisten-r.png`, `boliye-mlisten-r.png`, `boliye-dfull-r.png` (reduced-motion end state), `boliye-mfull-r.png`. Pre-review copy: `_shots/boliye.before-review.html`.
