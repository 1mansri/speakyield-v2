# 10 · Landing page: दाना, every grain speaks (approved, D44)

Chosen by the team on 17 Nov 2026 from three new directions (`../design-demos/landing-v5/`, direction C, `daana.html`). The earlier road design (`design/landing2/barah-kilometre.html`, D41, D42) is retired; its honesty rules below stay. The whole site follows this page: `/faq` now, `/app` in its own step (D44 g).

## Who it is for and what it must do

- Everyone at once: farmers (Hindi first, few words, a voice to tap), private buyers, traders and FPOs in any city, and reviewers or investors who must see within seconds what it is and that it is real. SpeakYield is a B2B2C platform (D46): farmers learn prices by voice and sell; buyers buy from the farmer's home, with our pickup or their own.
- One main action everywhere: **Get early access** (the form). Secondary: **Open the web app** (`/app`). `/faq` holds the longer answers.
- Keep it short. One line of reading per step; the grain draws the rest.

## The page, top to bottom

| Step | The grain draws | The words (Hindi / English) | Data |
|---|---|---|---|
| 1 | बोलकर बेचें / Sell by speaking | बस बोलिए: भाव जानिए, फ़सल बेचिए। ख़रीदार सीधे आपके खेत से ख़रीदते हैं। / Farmers ask prices and sell by voice. Buyers buy straight from the farm. | none |
| 2 | a telephone | एक कॉल में सौदा पक्का / One call, deal done: the farmer speaks on the phone, we bring a buyer onto the same call, the price is agreed and the deal is done | the vision (D46 f) |
| 3 | today's price, e.g. ₹24 | crop and unit; मंडी, कब, स्रोत; "Live today" | the app's database: the price the app gives in the default village now |
| 4 | one bar per mandi | same day, a different price at each mandi; under the bars once: crop, unit, date, Agmarknet | the app's database: the crop and day in the last 14 days on which the most linked mandis reported (the newest day on a tie), feed prices only, highest first (D46) |
| 5 | a pickup truck | हर शहर के ख़रीदार / Buyers from every city: buyers in your city and others buy from your home, in our vehicle or theirs | the vision, in the present tense (D46 e) |
| form | a frame, then a tick when sent | early access | saved, then emailed (below) |

The mic button plays the app's real story voice (the farmer's question and the phone's answer) and the grain hops to its loudness, with a subtitle in the page's language. Sound only on a tap.

## Rules

- **Real data only.** Every price carries its market, date and source and comes from the database the app uses. When there is none, the page says so and shows no number. No invented prices, users, quotes, partners or awards.
- **The home page shows the vision.** It says what SpeakYield does, in the present tense, with no "soon" or "in progress"; the early-access form says it is not open yet (D46 e). Only the live price and the mandi bars are marked live, and they are real data. The FAQ says plainly what works today and what is being built. No phone number is shown until one works (D42).
- **Name and contact.** SpeakYield only, never translated (बोलकर बेचें is the hero's slogan, not a name); no institution, no individual names. One address: support@speakyield.tech.
- **No photographs of farmers** (consent is not recorded).
- **Two languages.** Every visible string is in `src/ui/landing/content.ts` with `hi` and `en`; both are in the HTML and CSS shows one. The switch is a pair of plain links (`?lang=hi`, `?lang=en`) that the script turns into an instant switch, remembered in the `sy_lang` cookie.

## Identity

| Token | Value | Use |
|---|---|---|
| tarp | `#1657D9` (shade `#0E3FA8`, light `#3F7CF2`) | the ground |
| maize | `#FFC42E` to `#F28C1B`, tip `#FFF3D1` | grain, buttons, figures |
| navy | `#0A2A73` | text on maize |
| chilli | `#E8372C` | the mic and "Live today" only |

Type: **Bakbak One** for display and for the words the grain draws; **Akshar** 500/700 for text and controls. Self-hosted and subset by `scripts/fonts-subset.py` (budget 100 KB; 45 KB today).

## How it is built

- `src/ui/landing/Landing.tsx` renders every word on the server; `LiveStep` and `CompareStep` stream in after the page.
- `src/ui/landing/grain/GrainClient.tsx` runs the language switch and the voice, then loads `grain/engine.ts` (GSAP and three.js) after the page has shown.
- The stage is CSS-sticky for five steps; ScrollTrigger only smooths scroll progress. Nothing hijacks scrolling.
- Fallbacks: no WebGL shows the same words drawn in CSS grain; no script shows each step as a plain screen; reduced motion keeps every shape still.
- three.js and GSAP never enter `/app` (check the build's client manifest for `/app`).

## Early access (D44 d)

`POST /api/v1/early-access` checks the fields, drops scripts (hidden field, a form sent faster than 2.5 s), allows five requests per clock hour from one sender and 100 from everyone (counted atomically in `rate_limits`; the sender is a hash of the address our proxy saw), and saves the request in `early_access_requests`, which keeps no sender address. The Inngest cron `early-access-deliver` emails waiting requests to support@speakyield.tech through Resend every ten minutes, at most 20 a run and 8 attempts each; an email is sent once per request id. Without `RESEND_API_KEY` requests wait in the table.

## Acceptance

1. 1440 × 900, 1024 × 768, 390 × 844 and 360 × 640: no horizontal scroll; targets at least 44 px; visible focus ring.
2. Hindi and English both complete; the switch works with and without script.
3. No-script, no-WebGL and reduced-motion versions show every step's words.
4. `/app`'s first-load size is unchanged; three.js and GSAP are not in its bundle.
5. `e2e/landing.spec.ts` passes against a running app.
6. Tested by hand on one real Android phone (not yet done).
