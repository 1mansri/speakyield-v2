# taraazu (तराज़ू) notes

## Concept
The mandi's hanging balance is the whole first screen. The crop sack sits on the left pan; tapping the big red बोलिए disc (or a buyer row) drops money weights on the right pan, lifts the transport and fees weights off, and the beam settles toward money in hand.
The same scale tells Ask (a price weight lands, beam goes level), Compare (three buyers weighed, board reorders best first) and Sell (listing read back, हाँ, the sack leaves for a buyer).
Below it: a yellow signboard with the evidence and the three farmers on one road to one milestone, a red-oxide board with the formula and the rules, and a closing panel with the two actions.

## Palette (enamel sign-painter colours)
- Neel `#173F8A` / `#102E69`: enamel blue of mandi shop shutters and truck bodies (page ground)
- Peela `#F5BE1B`: chrome yellow of trader signboards and milestone caps (lettering, second board)
- Laal `#D3281E`: signal red used for the drop shade on hand lettering and the बोलिए disc
- Geru `#8C2A1C`: red-oxide primer of truck chassis and godown doors (rules board)
- Tota `#1F8A4C`: parrot green of truck border work (fees weight, हाँ)
- Safed `#FFF7E0`: enamel white lettering and the answer board
- Pital `#C9962E` / `#EBC866` / `#8A6217`: brass of the beam and pans; Loha `#2A2D33`: iron of hook and stirrup; Jute `#BF975C`: the bori
- Outline `#0B1F4A`: the sign painter's navy liner

## Fonts
- Yatra One (display, Devanagari + Latin): modelled on Indian railway sign lettering; used for all lettering, figures and SVG labels, with a hard red and navy drop shade
- Anek Devanagari (body, Devanagari + Latin)

## Skills loaded and what was taken from each
- skill-router: routed to landing-page-design, animate, mobile-native (read from disk)
- landing-page-design: one offer, one primary action ("Open the app") repeated top and bottom; no invented facts, samples marked
- animate: purpose gate (motion only as feedback or explanation), no scale(0), reduced-motion variant ships with it
- mobile-native: tap highlight off, touch-action manipulation, hover gated behind (hover) and (pointer: fine), press feedback on :active, user-select none on controls only
- frontend-design: palette and type from the subject's world; boldness spent on one object (the scale); no eyebrow labels
- design-taste-frontend: house rules used as review criteria (equal edges, every visual renders at all widths, no fade-in on every section, no violet); kit pipeline and gate not run
- emil-design-eng: strong ease-out curve token, 140 ms press feedback, spring physics that keeps velocity when interrupted, transform and opacity only
- ui-ux-pro-max: 48 px+ targets with 8 px+ gaps, visible focus rings per ground colour, contrast pairs checked, colour never the only signal (weights are also named in the formula strip)
- gsap-core: autoAlpha for weights, fromTo for drops, transform aliases
- gsap-timeline: one timeline per weighing with position parameters and .call() to sync beam target and formula terms
- gsap-scrolltrigger: onToggle pauses the physics ticker and the ring loop off screen; one `once` trigger draws the road
- gsap-plugins: Flip reorders the three buyer rows best first
- gsap-performance: single ticker callback, three transform writes per frame, will-change only on beam and pans, ticker removed off screen and when the tab is hidden

## Known weaknesses
- Only the maize, 10 quintal example has rupee figures (the only ones given). Other crops and quantities show the same structure marked नमूना, which can feel thin.
- Beam angles and weight sizes are illustrative, not proportional to rupees; the page says so.
- The ₹20 and ₹15 per kg sample prices in Ask reuse the rates the interviewed farmers sold at; maize shows no sample price.
- SVG transforms are attribute-driven (not compositor only); light, but not verified on a real mid-range phone. No real-device touch test was done.
- Yatra One's Latin letterforms are idiosyncratic (the z); intentional, but a matter of taste.
- CDN scripts carry no SRI hashes. Without GSAP the page still works, with instant state changes.
- "Open the app" and "Join as a buyer" point to `#` as briefed.

## Review pass (adversarial review and repair)
Skills loaded: skill-router (interface-review read through it), design-taste-frontend, emil-design-eng, ui-ux-pro-max, gsap-performance.
Fixed:
- Phone: crop and quantity chips now sit directly under the scale (they were below the answer board, so tapping one changed a sack that was off screen). Quantity row is one line.
- Phone: the header hid the name "SpeakYield"; it now shows under the Hindi mark.
- Added a one-line cue under the scale that changes with the tab ("Tap बोलिए to weigh all three buyers" / hear today's price / list the crop).
- Buyer rows: the Hindi-only "तौलिए" hint now carries "tap to weigh" for English readers.
- Contrast: quote red on yellow 3.0 -> 3.9 (large text), "₹1,880 more" on yellow 3.95 -> navy, dimmed formula terms 0.55 -> 0.75 opacity.
- Ticker pause when off screen now uses IntersectionObserver, so it no longer depends on ScrollTrigger loading.
- 360 px: the speak disc no longer touches the cue line.
Still weak: not tested on a real phone or with a real keyboard walk-through; non-maize crops show structure only; CDN scripts have no SRI; headless screenshots take the page mid-animation unless ?done=1 is used.
