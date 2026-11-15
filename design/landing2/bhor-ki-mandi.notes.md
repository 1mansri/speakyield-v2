# भोर की मंडी (bhor-ki-mandi)

## Concept
Farmers leave for the mandi before dawn, so the page is a real-time low-poly landscape that starts at night: Malti village, a village trader, an FPO and a mandi 30 km away, joined by one road.
The big बोलिए button plays Ask, Compare, Sell. Each tap moves the camera, sets the farmer's Hindi line as large type, raises stacks of sacks whose height is the money in hand, and moves the sky toward sunrise.
Below the scene the page keeps getting lighter (wet-road slate, first-light pink, morning sky, a tarpaulin band), so scrolling is the morning passing.

## Palette (from the pre-dawn mandi)
- `#0B1E3C` night: the sky an hour before sunrise. Page ground for the scene, ink on the light sections.
- `#1B5FB0` / `#134A8E` tarpaulin blue: the blue plastic sheet over mandi stalls. Stall roofs in 3D, reply rule, photo offset block, closing band.
- `#F28C1E` sodium orange: the sodium street lamp at the mandi gate. Lamps in 3D, the "Open the app" action, sample tags.
- `#FFD25A` lantern yellow: a kerosene lantern flame. The बोलिए button, the farmer's spoken lines, the sacks.
- `#1F2B36` / `#3A4957` wet-road slate: the road before sunrise. Evidence section and the 12 km road strip.
- `#F2BFB3` first-light pink: the horizon at first light. Farmers section and the mid-dawn sky.
- `#DCE8EF` morning: the sky once the sun is up. "Who it is for" section.
- `#F5F1EA` text on dark.
Contrast: navy on yellow, orange, pink and morning are all above 7:1; paper on night and slate above 12:1; white on tarpaulin about 6:1. A left and top scrim keeps the story text readable when the sky turns peach.

## Fonts
- Rozha One (Google Fonts, Devanagari + Latin): a fat-face display, chosen for the hand-painted signboard and truck lettering of a mandi. Used for every spoken Hindi line, prices, headings and the बोलिए button.
- Mukta (Google Fonts, Devanagari + Latin): body and labels.

## Skills loaded and what was taken from each
- skill-router: routed to landing-page-design, animate, mobile-native (read from the hidden library).
- landing-page-design: one offer, one audience, one primary action; "Open the app" is the only filled action above the fold and is repeated identically at the end; `text-wrap: balance` on headings. Its fixed font list (Geist/Manrope/Poppins) and classic hero structure were not used because the brief bans them.
- animate: the build gate. Motion is kept only where it explains (camera, sacks rising, voice ring) or gives feedback (press scale); exits are instant, entrances use ease-out with a 80 ms stagger.
- mobile-native: `100svh` for the scene, transparent tap highlight, `touch-action: manipulation`, `user-select: none` on controls, safe-area insets, hover styles gated behind `(hover: hover) and (pointer: fine)`.
- frontend-design: open with the most characteristic thing in the subject's world (the dawn trip) rather than a headline beside a mock phone; no eyebrow labels, no single accented word, numbering only on the list that is a real ranking.
- design-taste-frontend: used as review criteria: equal left and right content edges, every visual renders at each width (still SVG under the canvas), no captions under photos (names sit beside them as text rows), no fade-in on every section, no violet.
- emil-design-eng: `cubic-bezier(0.23, 1, 0.32, 1)` ease-out token, `scale(0.97)` press feedback at 140 ms, transitions rather than keyframes for interruptible UI, transform and opacity only.
- ui-ux-pro-max: touch targets 48 px or more (tabs 56, speak button 92 to 132), visible focus rings in a contrasting colour per ground, reduced-motion path, aria-pressed and aria-current on the controls, a polite live region for the story.
- threejs-animation: frame-rate independent procedural motion driven by elapsed time, `setAnimationLoop` rather than a manual rAF loop, instanced meshes with dynamic matrices for the sacks and the buyer lights.
- gsap-core: tweening a plain state object for camera, sky and stack progress; `overwrite`, `autoAlpha`, `gsap.matchMedia()` for reduced motion.
- gsap-timeline: one timeline per step with the position parameter (camera at 0, sacks at 0.55, buyer lights at 0.9); the previous timeline is killed when a new step starts.
- gsap-scrolltrigger: a single scrubbed moment, the lantern travelling the 12 km road, with `ease: "none"` and `invalidateOnRefresh`.
- gsap-performance: transforms only, `will-change` only on the moving labels and lantern, loops paused when the scene is off screen or the tab is hidden.
- gsap-plugins: registration rule (`gsap.registerPlugin(ScrollTrigger)` once, guarded); no other plugin was needed.

## Technical notes
- three.js r160 is loaded as an ES module with a dynamic `import()` from jsDelivr; GSAP 3.12.5 and ScrollTrigger from cdnjs with SRI hashes.
- About 14 draw calls: sky dome (sun in the shader), stars, ground, road, river, boxes, roofs, trees, lamps, sacks, 3 beams, voice ring, buyer lights. Pixel ratio capped at 1.5 on touch devices, 2 elsewhere. No post-processing.
- Rendering stops when the scene leaves the viewport or the tab is hidden.
- Fallback: if WebGL, the CDN or motion is unavailable (`prefers-reduced-motion`), a still SVG landscape with CSS sky layers is shown and the three places become an HTML bar chart on the horizon. Without JS all three steps are printed as a readable list.
- Review hooks: `?step=0..3`, `?place=trader|fpo|mandi`, `?still=1` (forces the fallback).

## Known weaknesses
- Verified only in headless Chrome with software WebGL; frame rate on a real mid-range phone was not measured.
- The stacks are counted from ₹19,000 (3, 8 and 13 sacks) so the gap is visible; this is stated on the page, but it is a truncated scale. The dark base under each stack stands for transport and fees and is not to scale, because the brief gives no breakdown.
- The 3D geography is a stylised stage, not a map. The ₹20 per kg in the Ask step reuses the interview figure and is marked नमूना / sample.
- On very short phones (360 x 640) the scene window is small and place labels crowd each other; the gloss line and part of the note are hidden there.
- The farmers section on desktop leaves some empty space under the portrait.
- No audio: the "spoken" lines are shown as type only.
- Screenshots were taken through `?step=` states; the animated transitions between steps were not captured frame by frame.

## Review pass (adversarial review and repair)

Skills loaded for the review: skill-router (routed to interface-review), design-taste-frontend, emil-design-eng, ui-ux-pro-max, gsap-performance.

Fixed:
- Every amount on the place labels now carries a visible "sample" tag (before, the Sell step showed ₹ amounts with no marker on screen).
- Sunrise: the sun disc was a large pale-green blob from additive overflow; it is now a small warm disc mixed into the sky.
- Place labels: collision handling rewritten (step up, step apart sideways, step down, then nearest free spot; offset kept between frames so labels do not hop). No more clipped or stacked labels at 360 and 390 wide.
- 360x640: the ranked list is dropped in the 3D Compare step (the tappable labels carry the same amounts) so the stacks are visible.
- Fog distance now scales with the pulled-back portrait camera.
- Evidence section: ₹100–200 round trip set as its own figure beside the paragraph, filling the empty right half on desktop; stacks on phone.
- Spoken-line leading tightened from 1.28 to 1.2.

Still weak: at 360x640 on the Ask step one place label sits away from its place; headless screenshots need the canvas fade removed to capture the scene (capture artefact, not a page bug); real-phone frame rate and the animated transitions are still unmeasured.
