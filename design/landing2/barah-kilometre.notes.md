# barah-kilometre — "बारह किलोमीटर"

## Concept
The page is the 12 km road from Malti to the Samastipur mandi, painted as a Mithila (Madhubani) frieze that draws itself as the cart advances.
The price slate reads "₹ ??" until km 12, the fare meter fills, question marks pile up in the sky, and the better price at another market appears only after the sale.
Then the road rewinds to km 0 and the visitor taps बोलिए to hear Ask, Compare and Sell at the doorstep.

Interaction: one big "Walk the next 3 km" button (also scroll, milestone buttons, left/right arrow keys, "Skip the road" link). The stage is CSS `position: sticky` driven by a scrubbed GSAP timeline, so scroll is never hijacked. Without JS, without the CDN, under reduced motion, or on very short viewports the road falls back to a plain stacked list of the seven stops plus the whole frieze in a side-scrolling strip.

## Palette (natural pigments of Mithila painting)
- Kajal `#1B1712` — lampblack (soot) used for the double contour line
- Haldi `#E5A823` — turmeric; page ground; also the yellow cap of Indian road milestones
- Neel `#24356F` — indigo; doorstep section, primary travel button
- Sindoor `#C8321B` — vermilion; fills, question marks, meter
- Patta `#2F7A3E` — green from bean (sem) leaves; plants, parwal
- Chuna `#F3EEDD` — lime wash of the mud wall the paintings sit on; frieze ground
- Gobar `#C9B07A` — cow-dung wash; the road surface

## Fonts (Google Fonts)
- Yatra One — Devanagari + Latin display, modelled on hand-painted Indian railway signage ("yatra" = journey); headings, price, milestones, spoken lines
- Mukta — Devanagari + Latin text face; body and buttons

## Skills loaded and what was taken from each
- skill-router → routed to the four below
- landing-page-design — one offer, one audience, one primary action ("Open the app"); no invented facts; 390 px check
- animate — the gate (purpose = explanation); CSS transitions for the tappable demo so it retargets; `cubic-bezier(0.23,1,0.32,1)`
- mobile-native — `svh` stage height, tap highlight off, `touch-action: manipulation`, hover gated by `(hover:hover) and (pointer:fine)`, safe-area padding
- animation-performance — transform/opacity only (plus SVG stroke/fill opacity for drawing), no inherited CSS-variable animation, `will-change` only on the frieze
- frontend-design — palette and type from the subject's world; boldness spent in one place (the frieze); structure that encodes information (milestones are real km)
- design-taste-frontend — house rules as review: no captions under images, no fade-in on every section, one dealt moment, real photographs only
- emil-design-eng — `scale(.97)` press feedback at 140 ms, strong ease-out, no `transition: all`, staggered replies
- ui-ux-pro-max — targets ≥ 48 px, visible focus rings, contrast (kajal on haldi, chuna on neel), reduced-motion path
- gsap-core — transform aliases, function-based values, `svgOrigin` for the wheels
- gsap-timeline — one paused master timeline with position parameters per km segment; separate load intro
- gsap-scrolltrigger — ScrollTrigger on the top-level timeline only, `scrub`, `invalidateOnRefresh`, refresh after fonts load
- gsap-plugins — checked DrawSVG; used plain `stroke-dashoffset` with `pathLength="1"` instead, to keep to two pinned CDN files
- gsap-performance — few tweens (one per painted group), nothing looping off-screen (sun rays pause via IntersectionObserver)

## Verification
Screenshots in `_shots/barah-kilometre-*.png`: desktop 1440×900 steps 0, 2, 4, 5, 6; phone 390×844 steps 0, 4, 5; 360×640 steps 1, 4; flat full page desktop and phone; doorstep demo states. `?step=0..6`, `?flat=1`, `?talk=0..2` are test hooks. `data-ready="1"` confirmed via `--dump-dom`.

## Known weaknesses
- Not tested on a real phone; sticky + scrub feel, safe areas and tap latency need hardware.
- The "fold" is a rewind of the frieze to km 0, not a literal paper fold.
- On desktop the road ahead of the cart is intentionally unpainted until it comes within sight; on very wide screens the far right of the band is blank road at km 0.
- The Ask reply reuses ₹20 a kg as a sample and is stamped नमूना; it does not show a real date or source string.
- Deepmala Kumari and Kundan Kumar are placed at km 9 and km 3 as storytelling stops, not as surveyed locations.
- CDN scripts have no SRI hashes.
- 360×640 fits, but hides the stop photo and the fare meter to do so.

## Review pass (adversarial review and repair)

Skills loaded for the review: skill-router (routed to interface-review), design-taste-frontend, emil-design-eng, ui-ux-pro-max, gsap-performance.

Fixed:
- Phone text was clipped behind the frieze at common real heights (360x740, km 12 stop). Portraits now float beside the milestone and heading on phones so paragraphs run full width; a 701-800 px height tier drops the fare meter and shortens the frieze.
- Phones had no progress cue and no way to skip the road. Added seven milestone pips and a 48 px "Skip the road" link above the travel button.
- Upright tablets (768x1024) showed a large empty band and phone-sized type; they now get their own tier (larger type, taller frieze, centred stop).
- Small laptops (1024x768, 1280x720): slate overflowed behind the frieze and the helper text wrapped to five lines. Added a compact tier.
- The cart rested on top of trees and plants at km 3, 6 and 9. Frieze scenery re-spaced so every resting spot is clear road.
- Question marks now leave the sky when the road folds back to km 0.
- Deepmala Kumari's portrait is at km 9 (her stop); the km 12 photo uses the wider frame of Jay Kishor Singh instead of a second copy of the portrait crop.
- The Ask reply now speaks a source ("स्रोत: नमूना डेटा") next to its sample stamp.
- The doorstep demo plays Ask once when the button scrolls into view, so the right column is not an empty indigo field; quick repeated taps on the travel button now advance one stop per tap.

Still weak: not tested on a real phone; photo is hidden under 700 px viewport height; CDN scripts have no SRI; headless screenshots of ?step states need the iframe probe.
