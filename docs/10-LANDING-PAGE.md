# 10 · Landing page: बारह किलोमीटर (approved)

Approved by the team on 14 Nov 2026 after two rounds of design drafts. The approved reference build is a single self-contained file:

`design/landing2/barah-kilometre.html` (designer's notes: `design/landing2/barah-kilometre.notes.md`, screenshots: `design/landing2/_shots/barah-kilometre-r-*.png`)

**Port this file; do not redesign it.** The job in Phase 4L is to move it into the Next.js project, keep it pixel-faithful, and make it meet the budgets below.

## Who it is for and what it must do

- Audience: the challenge jury, buyers and FPOs. Farmers do not see it; they are sent straight to the app (`/app`, by link, QR code or home-screen icon).
- One job: make the visitor feel the problem in under a minute, then send them to the working app. Primary action "Open the app" (`/app`); secondary "Join as a buyer" (`/buyer`); a text link "See how it works" (`/faq`).
- It opens the 5-minute video: a screen recording of the road from km 0 to km 12 is the first 25 seconds of the pitch (`08-STAGE2-DOSSIER-AND-VIDEO.md`).

## Routes (see D15)

| Route | What | Audience |
|---|---|---|
| `/` | this landing page | jury, buyers, FPOs |
| `/app` | the farmer app (everything `03-UI-UX-DESIGN.md` calls the farmer path) | farmers |
| `/buyer`, `/admin` | buyer sign-up and board; team admin screen | buyers, team |

The web app manifest's `start_url` is `/app`. Every QR code and link given to a farmer points to `/app`.

## The story, stop by stop

The page is the 12 km road from Malti to Bazar Samiti, Samastipur, drawn as a Mithila (Madhubani) frieze that paints itself as a cart moves. A black price slate reads "₹ ??" the whole way.

| Stop | What the visitor sees | Source of the fact |
|---|---|---|
| km 0 | Jay Kishor Singh, 2 bigha, loads parwal; price unknown | interview |
| km 3 | Kundan Kumar; the trip costs ₹100–200 | interview |
| km 6 | question marks pile up in the sky; fare meter fills | — |
| km 9 | Deepmala Kumari; she has her own smartphone and uses YouTube | interview |
| km 12 | the slate flips to ₹20 a kg; “उचित दाम नहीं मिल पाता है।” | interview |
| बाद (after) | the better price elsewhere is drawn only after the sale | interview (learns too late) |
| घर (home) | the road rewinds to km 0: SpeakYield answers at the doorstep | product |

Then two plain sections: the doorstep demo (a sun-shaped बोलिए button plays Ask, Compare, Sell as spoken lines, each stamped नमूना) and the closing section (cost, promises, field photo, the two actions).

Honesty rules that apply here as everywhere:
- km 3 and km 9 are storytelling stops, not surveyed locations of those farmers. Do not caption them as places where the farmers live.
- Every rupee figure in the demo sections carries the नमूना / illustrative stamp, or is replaced by a live value fetched from the app's own price endpoint with its market, date and source. Never show an unlabelled invented number.
- Only "IIT Kharagpur" as the team's institution.

## Visual identity (shared with the farmer app since D40)

This identity now belongs to the whole product: the farmer app at `/app` uses the same palette, typefaces and Mithila-manner art (`03-UI-UX-DESIGN.md`, D40). Put the tokens and fonts in one shared place and use them from both routes. What stays landing-only is GSAP and the scrubbed road; the app gets the same look with CSS.

| Token | Value | Use |
|---|---|---|
| `--kajal` | `#1B1712` | line work, text, price slate |
| `--haldi` | `#E5A823` | page ground, milestone caps |
| `--neel` | `#24356F` | doorstep section, travel button |
| `--sindoor` | `#C8321B` | fills, question marks, fare meter |
| `--patta` | `#2F7A3E` | plants, parwal |
| `--chuna` | `#F3EEDD` | frieze ground |
| `--gobar` | `#C9B07A` | road surface |

Type: **Yatra One** for headings, the price, milestones and spoken lines; **Mukta** (400/500/700) for body and buttons. Self-host both with `next/font` (subset Devanagari + Latin); no request to Google at run time.

Art: the frieze is original inline SVG in the Mithila manner (double contour line, flat natural-pigment fills, sawtooth borders). Keep it as SVG; do not replace it with images or stock illustration.

## Interaction and motion

- One large control, "Walk the next 3 km", plus scroll, seven milestone buttons (pips on phones), left/right arrow keys and "Skip the road".
- The stage is `position: sticky`, driven by one paused GSAP timeline scrubbed by ScrollTrigger. Scroll is never hijacked or smoothed.
- Animate only transform, opacity and SVG stroke-dashoffset. Sun rays pause off-screen.
- Fallback: without JavaScript, under `prefers-reduced-motion`, or on viewports shorter than 540 px, the road is a plain stacked list of the seven stops with the whole frieze in a side-scrolling strip. This fallback must keep working after the port.
- GSAP is allowed here because the page is a separate route with its own bundle (D9, D15). Install `gsap` with pnpm and import it only inside the landing route's client component; it must not appear in the `/app` bundle.

## Responsive tiers (already built in the reference; keep them)

| Viewport | Behaviour |
|---|---|
| phone, height > 800 px | slate on top, floated portrait, frieze, pips and travel button |
| phone, 701–800 px high | fare meter hidden, shorter frieze |
| phone, 541–700 px high | portraits, meter and pip row hidden so the text fits |
| any, ≤ 540 px high | stacked fallback |
| tablet upright (≈ 768 × 1024) | larger type, taller frieze, centred stop |
| small laptop (1024 × 768, 1280 × 720) | compact slate and heading, helper text hidden under 1180 px |
| desktop ≥ 1440 | two-column stop with slate at right |

## Budgets and acceptance (Phase 4L)

1. Looks the same as the reference at 360 × 640, 390 × 844, 768 × 1024, 1280 × 720, 1440 × 900 and 1920 × 1080 (compare against the `_shots` screenshots).
2. No horizontal scroll at any of those sizes; every target ≥ 48 px; visible focus ring; the whole road can be travelled by keyboard alone.
3. Reduced-motion and no-JavaScript fallbacks render all seven stops.
4. Fonts and GSAP are self-hosted; the strict CSP from `06-SECURITY-AND-SCALE.md` holds on `/` with no third-party origins.
5. Lighthouse on a throttled mid-range profile: performance ≥ 90, accessibility ≥ 95, layout shift under 0.05. Photographs through `next/image` with fixed dimensions.
6. `/app` first-load size is unchanged by this phase (compare the build output before and after).
7. Tested by hand on one real Android phone: the road scrubs smoothly, the travel button responds at once, nothing sits under the system bars.

## Known weaknesses in the reference to fix during the port

- Never tried on a physical phone (item 7 above).
- The Ask reply in the doorstep demo shows a sample price; wire it to the app's price endpoint so it shows the real market, date and source, and keep the sample stamp as the fallback.
- English headings in Yatra One are slightly hard to read at length; keep English headings to one line or set long English lines in Mukta 700.
- CDN script tags (cdnjs) and the Google Fonts link in the reference file are replaced by self-hosted files in the port.
- Photographs are read from `design/landing/assets/`; copy `farmer1.jpg`, `farmer2.jpg`, `farmer3.jpg`, `jay.jpg`, `field.jpg` into `public/landing/`.

## Skills to load for the port

`frontend-design` (brief = this doc; the direction is fixed) → `gsap-react`, `gsap-scrolltrigger`, `gsap-performance` → `emil-design-eng` for press feedback → `ui-ux-pro-max` for the accessibility pass → `web-perf` for the Lighthouse run → `run` to look at it in a browser at each size.
