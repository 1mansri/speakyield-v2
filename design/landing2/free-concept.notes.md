# free-concept: the radio that answers back

## Concept
The page is a village transistor radio, the object a Samastipur farmer already trusts for farm news and mandi rates.
The visitor tunes a dial across five stations (Ask, Compare, Sell, Why, Pilot); each station plays one spoken exchange between a farmer and SpeakYield.
A radio tells everyone the same rate and cannot be asked anything; this one is asked aloud and answers, which is the product.

Checked against the banned list: no cream ground, no near-black with neon, no chalkboard, no card grid, no soft shadows (no shadows at all), no gradients or glass, no uppercase eyebrows, no numbered markers, no scroll fade-ups, no phone mock hero, no stat row, nothing violet, none of the banned fonts.

## Layout
One set, not a stack of sections: maker's plate, the name in Devanagari, the dial, and the "on air" area that the dial controls. A dark back plate (team, registration, photo consent) closes it.
Phone: the dial leaves the page flow and sits fixed under the thumb at the bottom edge with a safe-area inset; knobs are dropped; station content becomes one column.

## Palette (from the subject's world)
- `#F0B429` makka: maize kernels, the crop in the worked example. Radio body and page ground.
- `#C4880C` shaded maize: the perforations of the speaker grille.
- `#17382A` dark stripe of a parwal (pointed gourd) skin: dial window, ink, borders, buttons.
- `#2A5A40` mid parwal green: dial bezel, knob ribs, secondary bars.
- `#E3ECC6` pale stripe of a parwal: the lit dial glass where the app's answer appears.
- `#A9BF94` unlit print on the dial scale.
- `#D5341F` the red pointer of a radio dial: needle, sample tags, the बोलिए button.
- `#141A12` ink for body text.

## Type
Anek Devanagari (Google Fonts, variable width 75 to 125 and weight 100 to 800), one family for Devanagari and Latin.
Width is the design axis: condensed (88%) for station names printed on the dial, expanded (112 to 125%) heavy for what the farmer says and for figures, normal width for reading text.

## Interaction
- Tap a station, tap anywhere on the dial (nearest station), press either knob, or use Left/Right/Home/End on the focused station. Deep links: `#compare`, or `?s=2`. `?still=1` jumps the broadcast to its end frame (used for screenshots).
- GSAP timeline per station: needle travels with a small overshoot, knobs turn in the direction tuned, a burst of static clears, the farmer's words arrive one by one while the speaker bars move, then the answer lines arrive; on Compare the bars grow from zero and the rupee amounts count up.
- Keyboard tuning moves the needle in 160 ms and skips the broadcast.
- Only transform and opacity are animated. No infinite loops. ScrollTrigger pauses a running broadcast when the set leaves the viewport.
- Without JS or without the CDN: stations are plain anchor links and all five stations are stacked and readable. With reduced motion: instant switch, everything visible.

## Skills loaded and what each gave
- skill-router: routed to landing-page-design, animate, mobile-native (read from disk).
- landing-page-design: one offer, one audience, one primary action; "Open the app" is the same label everywhere, with one secondary.
- animate: name the purpose before building; every motion here is explanation (broadcast) or feedback (press, needle).
- mobile-native: tap-highlight off, hover gated behind `(hover:hover) and (pointer:fine)`, `touch-action: manipulation`, `viewport-fit=cover` plus `env(safe-area-inset-bottom)` for the bottom dial.
- frontend-design: one bold element (the dial) with everything else quiet; no accent-word headline, no all-caps labels, no dot-joined meta strings.
- design-taste-frontend: house rules as review criteria: no captions under photos, real photographs only, equal left and right edges, nothing hidden under reduced motion, no fade-in on every section. Its kit pipeline and gate were not run.
- emil-design-eng: strong ease-out curve `cubic-bezier(.23,1,.32,1)`, `scale(.97)` press feedback at 140 ms, no animation on keyboard-initiated actions, never animate from scale 0.
- ui-ux-pro-max: 48 px minimum targets (stations, knobs, buttons), contrast above 4.5:1 for text (dark green on maize is about 6.8:1), visible focus rings, tab semantics with arrow keys.
- gsap-core: `fromTo` with `autoAlpha`, function-based values, transform aliases.
- gsap-timeline: one timeline per station with a `say` label and position parameters; finished with `progress(1).kill()` before the next so nothing stays half hidden.
- gsap-scrolltrigger: a standalone `ScrollTrigger.create` with callbacks only, no pin and no scrub, so scrolling is never trapped.
- gsap-plugins: decided against SplitText and ScrambleText; Devanagari is split by whole words only so conjuncts and matras are never cut.
- gsap-performance: transforms and opacity only, `will-change` only on the needle, knobs, bars and words, stagger instead of many tweens.

## Known weaknesses
- Content sits behind five stations; a juror who never tunes sees only Ask. The hint line, knobs and lit labels mitigate this but do not remove it.
- The sample price (₹2,000 a quintal) is derived from the interviewed ₹20 a kg and is marked नमूना; the read-back wording on Sell is also sample wording.
- The compare bars start at zero, so the three amounts look close; the ₹1,880 difference is stated in words.
- The dial is tap and key operated, not draggable.
- Subresource integrity hashes are not set on the two cdnjs script tags.
- Verified in headless Chrome at 360, 390, 820, 1440 and 1920 px only; not tested on a physical phone, in Safari, or with a screen reader.

## Review pass (adversarial review and repair)
Skills loaded for the review: skill-router (routed to interface-review, read from disk), design-taste-frontend, emil-design-eng, ui-ux-pro-max, gsap-performance.
Fixed:
- A lit window, one station wide, now travels with the needle so the tuned station is obvious at a glance (transform only).
- A "Next station" button under every broadcast walks a visitor through all five stations; on the last it returns to the first.
- On phones, tuning from the fixed bottom dial while scrolled deep in a station now brings the top of the new station into view (on desktop it brings the dial back if it had scrolled away).
- The farmer's quote was hidden from screen readers (aria-hidden words plus aria-label on a q element); the words are now plain spans.
- Tightened the gap between the Devanagari name and "Sell by speaking"; larger name at tablet widths; taller speaker grille with a width cap so the bars do not turn into blocks at 768 px.
- Static burst is feathered at its left and right edges instead of showing a hard rectangle.
- Removed will-change from the 34 wave bars and the quote words.
- Photo alt text no longer claims the field is in Malti.
Verified in a real Chromium (Playwright): broadcast timeline plays to the end, count-up ends on the exact figures, four rapid taps leave no line hidden, no console errors. No horizontal overflow at 360, 390, 768, 1440.
Still weak: headless screenshots are end frames (?still=1); no physical phone, Safari or screen-reader run; no SRI on the CDN scripts; the dial is not draggable.
