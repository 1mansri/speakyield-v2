# 07 · Phase plan

Six phases plus one short landing-page phase (4L). The farmer app is served at `/app` from Phase 0 onward; `/` is a one-line placeholder linking to `/app` until Phase 4L. Phases 0–3 are the minimum for the prototype presentation and the video. Phase 4 produces the numbers that win marks. Phase 5 is the pitch and the form. Do not start a phase until the previous phase's acceptance checks pass; do not add features that are not listed.

Rough effort with Opus doing the coding and you reviewing and testing on a phone: Phase 0 half a day · Phase 1 one to two days · Phase 2 one day · Phase 3 one to two days · Phase 4 one to two days · Phase 4L half a day to one day · Phase 5 one to two days.

How to run each phase: open Claude Code in `C:\code\seva-first\prototype`, paste the phase prompt, and let it work. Which skill to load for which task is in `11-SKILLS-GUIDE.md`; the URL, API, database and weak-network rules every phase must follow are in `12-WEB-AND-DATA-STANDARDS.md`. At the end of each phase run `/code-review`, fix what it finds, test the acceptance checks yourself on a phone, then commit.

---

# Part B · The end product (D48–D50) — the current plan

Part A (below) built the price-by-voice web app: Phases 0, 1, 4L and 4A are done. Part B turns it into the end product of D48: four roles, the website and a Sarvam phone agent on one database, deals, delivery and direct UPI payments. **Part A's Phase 3 is replaced by B1, B2 and B4.** From Phase 2, the compare logic stands and feeds B2; tasks 3–5 (model fallback, context carry-over, offline) move to B7. Phase 4's measurement, trace and standby work moves to B7. Phase 5 (the Stage 2 pitch) runs whenever the challenge's deadline requires, on the state `main` is in then.

Scope, walkthroughs and the definition of done: `01` Part B. Tables and endpoints: `04` Part B. Security: `06` Part B. The same rules apply as in Part A: one phase at a time, nothing unlisted, every phase ends with `/code-review` and its acceptance checks, and every UI task first loads the skills in `03`'s table (`skill-router` first). Rough effort: B1 1–2 days · B2 1–2 · B3 2–3 · B4 2–3 · B5 1–2 · B6 1–2 · B7 2.

## B0 · Decisions and plan (done when merged)

Tasks: D48–D50 in `09`; CLAUDE.md rules 3, 4, 7, 10, 10a, 11 and 15; `00`, `01`, `02`, `04`, `06` and this Part B. No code.

## B1 · Accounts and approvals

**You first:** in the Clerk dashboard, enable sign-up by email and by phone, and add India to the SMS allowlist (if it cannot be added, phone sign-up waits and email is used).

Tasks
1. `(staff)` route group with `<ClerkProvider>`, `/sign-up`, `/sign-in`; a role chooser after sign-up (buyer or delivery partner); `StaffIdentity` port replacing `BuyerIdentity`, with fake and contract test. Load `clerk-nextjs-patterns` first.
2. Migration: the `buyers` changes, `delivery_partners`, `consents`, phone encryption and hash for every role (`04` Part B).
3. Buyer profile (`PUT /api/v1/buyers/me`, extended) and partner profile (`PUT /api/v1/partners/me`), with notice and consent.
4. `/admin`: pending buyers and partners with Approve and Block.
5. Pages `/buyer` and `/delivery` show the profile and "waiting for approval" until approved. `noindex`.

Acceptance
- A buyer and a partner each sign up through the normal flow (email; phone too if India is enabled), appear pending in `/admin`, and are approved; a pending one gets 403 from every approved-only endpoint.
- `/app` makes no request to Clerk and its bundle is unchanged (size before and after).
- Phone numbers are encrypted at rest and never appear in an API response to another user.

## B2 · Buyer offers

Tasks
1. Migration: `offers`; `buyers.available`. (`pending_confirmations` moved to B3, the first phase that uses it.)
2. `core`: offer validation (deductions, quantity range, validity no later than midnight), `rankOffers` and money in hand (`04` Part B), table-driven tests including the deck's example still passing for mandi prices.
3. `/buyer`: offers list, set or change an offer (price, deductions, quantity range, pickup villages, buyer collects, validity), withdraw, and the availability switch; each change a new row (`04`). Live refresh within 3 s.
4. `/app` price reply: the best live offer for the farmer's village beside the freshest mandi price, each with its source (rule 4); new `core/replies` templates; the tap path unchanged.
5. Inngest `offers-expire` (marks nothing live past `valid_until`; reads already ignore expired rows, so this is housekeeping).

Acceptance
- An approved buyer's offer is heard and seen in `/app` for a village in its pickup area within 3 s, with the buyer's name, the time it was set and "ख़रीदार का भाव"; after `valid_until` it is not.
- A pending buyer's offer is never shown. Money-in-hand numbers on screen equal `core/pricing` output (a test asserts it).

## B3 · The Sarvam agent trial

**You first:** create the Sarvam Voice Agents account, rent a number (KYC), and create an empty agent. Tell me the organisation, workspace, agent and number ids (not secrets). Make two long random strings and put them in `.env.local` and Vercel yourself as the tool bearer token and the webhook signing secret; I add their names to `env.ts`, `.env.example` and `06` in the same commit (rule 16). Confirm whether the outbound API takes the existing Sarvam key.

Tasks
1. Read Sarvam's current docs for tools, variables, webhooks, outbound and transfer (rule 8); record what was read and when in `agent/sarvam/README.md`.
2. Migration: `agent_calls`, `agent_tool_calls`, `phone_confirmations`; `farmers` changes.
3. `/api/v1/agent` tools for B3 (`04` Part B), each a thin route over a use case, with the `{ ok, say, data }` reply, bearer check, Zod, logging, and a 1.5 s budget; tools take words, not numbers.
4. `agent/sarvam/prompt.md` and `tools.json`: the agent's Hindi instructions (read `say` as given, no other number, confirm by conversation, no keypad menus, the spoken consent notice) and tool definitions with their failure lines; step-by-step dashboard instructions for you.
5. Signed webhook → `agent_calls` → the transcript number check → `/admin` calls view with mismatches.
6. Farmer registration on the website: `/app/register` (keypad, taps, voice), the agent's confirmation call through `CallPlacer` (Sarvam instant outbound), the farmer cookie on `confirmed`.
7. Buyer voice changes: `propose_offer_change` / `confirm_offer_change` with the ±20% cap; `set_availability`; the "not me" button on `/buyer`.

Acceptance
- From a phone never seen before: a price heard with its source, then registration by voice with a spoken yes recorded in `consents`.
- A buyer calling changes an offer by voice and the change shows on `/buyer` within 3 s with its call id; a 30% change is refused.
- A farmer registers on `/app/register`, the agent calls, the farmer says yes, and the cookie is set.
- `/admin` shows every test call with its tool replies; the number check reports no mismatch on 10 test calls (or the mismatches and the instruction fixes are recorded).
- Sarvam down or a tool failing: the agent says its failure line; the website keeps working.

## B4 · Deals: request, call the buyer, join the call

Tasks
1. Migration: `deals`, `deal_attempts`, `notifications`, `push_subscriptions`; drop `listings` and `listing_interests` after checking production holds no rows.
2. `core`: the deal state machine as a handler map (D48 g), with table-driven tests for every transition, timeout and retry.
3. `quote_sale` / `confirm_sale` tools and `POST /api/v1/deals` from `/app` (same use case); quantity from the farmer's words.
4. Inngest `deal-dispatch`: rank, then one buyer at a time: available → `CallPlacer` with the deal token plus a notification; unavailable → notification only; per-buyer timeout, overall window, then "no buyer" to the farmer.
5. `respond_to_deal` → transfer to the farmer (Sarvam `call_transfer`); if the transfer fails, a call back to the farmer to confirm.
6. `Notifier`: the in-app list with a sound, web push (verify the current Web Push and VAPID requirements first; a new secret by rule 16), email through Resend.
7. `/buyer` deals list with Accept and Decline; both sides see the other's number only after confirmation.

Acceptance
- Walkthroughs B-1, B-2 (both paths) and the decline path of `01` pass three times in a row on real phones.
- A repeated `confirm_sale`, webhook or Accept never makes a second deal or attempt (tests and a manual repeat).
- Which number the farmer sees on a transferred call is recorded in D49.

## B5 · Delivery partners

Tasks
1. Migration: `delivery_jobs`; `transport_rates` as the rate card; `/admin` rate card editor.
2. A deal with `fulfilment = delivery` creates its job on confirmation (same transaction); the charge in the farmer's quote comes from the active rate row.
3. `/delivery`: open jobs in the partner's area and capacity, Accept (conditional update; first wins), picked up, delivered; notifications to the farmer (by the agent or the website) and the buyer.

Acceptance
- Two partners accept the same job at once: one wins, the other is told it is taken (test and manual).
- The delivery charge the farmer heard equals the job's charge and `core/pricing` output.

## B6 · Direct UPI payments

Tasks
1. Read NPCI's current UPI linking spec; decide QR decoding versus storing the image (D50 a); run `security-review` on the upload design before building it.
2. Migration: `payout_accounts`, `payments`.
3. Payout account on `/app` (camera QR or helper-typed UPI ID) and on `/delivery`; by voice "UPI इसी नंबर पर है"; change protection from `06` Part B.
4. On delivery (or on confirmation when the buyer collects): two `payments` rows; the payer's screen shows the UPI link and QR with the amount; "paid" with optional UPI reference; "received" by tap or `confirm_payment_received`; mismatches to `/admin`.

Acceptance
- Walkthrough B-4 passes end to end with real UPI payments of a small amount between team members' accounts.
- No amount on any screen is typed by a person; every amount equals `core/pricing` output.

## B7 · Hardening and measurement

Tasks
1. Full `security-review`; `06` checklists (Part A and Part B) ticked.
2. Latency of agent tools (90th percentile under 1.5 s) and of `/app` turns; fix the slowest. Add a cache or Redis only where a measurement shows the need, behind a port.
3. From Part A: model fallback, context carry-over and offline prices (Phase 2 tasks 3–5); the evaluation scripts and `eval/RESULTS.md` (Phase 4 tasks 2–4), now including the transcript number check over all trial calls; the standby copy (Phase 4 task 8).
4. Walkthroughs B-1 to B-6 on real phones, three times in a row.

Acceptance: `01` Part B definition of done, with evidence for each item.

---

# Part A · The Stage 2 prototype

---

## Phase 0 · Foundation (walking skeleton)

Goal: a deployed app where a tap returns a real price from the database, through the full layer structure.

Tasks
1. Scaffold with pnpm (pin `packageManager`): Next.js + TypeScript strict + Tailwind + Drizzle + Vitest + Playwright + ESLint with the import-boundary rule (`core` cannot import `adapters` or `app`).
2. Create the folder layout from `02-ARCHITECTURE.md`; `composition/env.ts` (Zod), `.env.example` and the test that keeps the two in step (`06`), and `container.ts`; the `UnitOfWork` port and its Drizzle adapter (pick the Neon driver that supports transactions, `12` §4.3); the query-count test helper (`12` §4.2).
3. Schema and migrations for all tables in `04-DATA-AND-API.md`.
4. Price pipeline: `agmarknetSource` adapter, `refreshPrices` use case, the Inngest client, the `prices-refresh-daily` function and `/api/inngest` (run it locally with the Inngest dev server). First run a coverage probe and write `eval/price-coverage.md` (which Bihar markets report which of our crops, how fresh).
5. Reference-data script: crops, aliases, villages, markets chosen from the coverage probe, OSRM distances, transport rate. No buyers, users, listings or prices are seeded. `pnpm prices:report` adds a real field-reported price by hand.
6. `core/pricing` with unit tests, including the deck's worked example.
7. `POST /api/v1/session`, `POST /api/v1/tap/turn` for `ask_price`, `/api/health`. A bare page with crop buttons that shows the returned card.
8. GitHub Actions `ci.yml` (frozen install, typecheck, lint, test, build, secret scan, `pnpm audit`) and Vercel deploy in `bom1`; connect Inngest to the Vercel project.
9. `Dockerfile` (multi-stage, Next standalone output, non-root), `.dockerignore`, `compose.yaml`. Prove the image runs locally. The Lightsail and Dokploy set-up itself is Phase 4.

Acceptance
- Tapping a crop on the deployed URL shows a price with market, date and source from the database.
- `pnpm test` green; boundary rule proven by a deliberately wrong import failing lint (then removed).
- The price refresh shows as a successful run in the Inngest dashboard, and rows it wrote are in `prices`.
- `docker compose up` serves the same page from the image.
- The tap turn is served from `/api/v1/…`, sends a `clientTurnId`, and a repeated id returns the same response; the query-count test passes.
- `eval/price-coverage.md` exists and the seed markets come from it.

Prompt for Opus
> Read `CLAUDE.md`, then `docs/00`, `01`, `02`, `04`, `06` (the environment-variables section), `09` and `12` (§4 and §5). Build Phase 0 from `docs/07-PHASE-PLAN.md` exactly: tasks 1–9, nothing more. This folder is not a git repository yet: run `git init` first and commit per task. Use pnpm. Real keys are in `.env.local`; never print them, and do not add environment variables beyond `.env.example`. Verify Next.js, Drizzle, Neon, Inngest and data.gov.in details from their current documentation, not memory. Write tests for `core/` as you go. Where a step needs me (a login, a dashboard setting, a missing key), stop and tell me exactly what to do. Finish when every Phase 0 acceptance check passes; show me the evidence for each and say which checks you could not run.

---

## Phase 1 · Ask a price by voice (the heart of the demo)

Goal: demo script steps 1, 2 and 7.

Tasks
1. `useRecorder` (capture, level meter, auto-stop, MIME probing), `useAudioQueue` (single unlocked element), earcons.
2. `sarvamStt` adapter + in-memory fake + shared contract test.
3. `core/understanding`: normaliser, Hindi number/unit parser, lexicon matcher, rule intents — with a table-driven test file of at least 40 sentences.
4. `core/dialogue` (states needed for price and crop choice) and `core/replies` (price, stale price, not understood) with the Hindi number formatter.
5. `sarvamTts` + `cachedTts` + `vercelBlobAudioStore` (with an in-memory fake and contract test) + a script that pre-generates fixed phrases into blob storage.
6. `POST /api/v1/voice/turn` wired through `handleVoiceTurn`; trace recorded to `turns`.
7. Farmer UI screens 1–5 and 11–14 from `03-UI-UX-DESIGN.md` using the `frontend-design` skill with that doc as the brief.
7a. The first-visit flow from `03` "First visit": village from `/app?v=…`, story (four animated SVG scenes, CSS motion only, and one audio file, within 150 KB), first price by a crop tap, the guided voice turn, the microphone explainer before the browser's prompt, new-user listening timings, device memory, the short greeting on later visits, the in-app browser button.
8. Tap-only mode when the mic is unavailable.

Acceptance
- On a real Android phone: "आज परवल का भाव क्या है?" → spoken and shown answer; five crops tried; unclear speech → crop tiles.
- Mic permission denied → the whole flow still works by tapping.
- First visit on a phone with cleared data: a price is heard within 40 seconds, and the browser's microphone prompt appears only after the explainer, on the first mic tap. Second visit: no story, short greeting.
- Every external call has a timeout; pulling the Sarvam key gives tap-only mode, not an error page.

Prompt for Opus
> Read `CLAUDE.md` and `docs/03`, `05`. Build Phase 1 from `docs/07-PHASE-PLAN.md`, tasks 1–8. Load the `frontend-design` skill for the UI with `docs/03-UI-UX-DESIGN.md` as the fixed brief (direction is already chosen), and the `claude-api` skill is not needed yet. Check Sarvam's current STT and TTS docs before writing the adapters. Use the `run` skill to verify at 360 px. Stop at the acceptance checks and list what I must test on a physical phone.

---

## Phase 2 · Where to sell (money in hand)

> Part B: the compare logic feeds B2's offer ranking; tasks 3–5 move to B7.

Goal: demo script step 3.

Tasks
1. `WHERE_TO_SELL` intent, `NEED_QUANTITY` state, quantity screen (voice, chips, keypad).
2. `rankOptions` use: markets reachable from the village, latest price each, net calculation; compare reply template; compare card. Only prices from today and the two days before are ranked; older ones are said with their date apart from the ranking (D45).
3. `claudeIntent` adapter (model fallback) + fake + contract test; load the `claude-api` skill first. Injection test set.
4. Context carry-over (crop remembered between turns); `REPEAT`.
5. Offline: last-known prices (`/api/v1/prices` → IndexedDB) with an "पुराना भाव" label, and the small service worker (`public/sw.js`, scope `/app`) that caches the app shell, earcons and fixed phrases (D21).

Acceptance
- "कहाँ बेचूँ?" after a price question asks only for quantity, then speaks the best market and shows up to three ranked options with transport shown.
- Net amounts on screen equal `core/pricing` output for the same inputs (a test asserts this).
- Airplane mode after one use: `/app` still opens, last prices still shown, labelled old.

---

## Phase 3 · Sell by one sentence, and the buyer sees it

> Replaced by Part B: B1 (accounts), B2 (offers) and B4 (deals). Kept for reference; do not build it as written.

Goal: demo script steps 4–6. After this phase the minimum demo is complete.

Tasks
1. `SELL` intent, `CONFIRM_LISTING`, `NEED_PHONE`, `POSTED` states; yes/no by voice and tap; the agreement step before the keypad (spoken explanation, one tick box, tick recorded); phone keypad with read-back; the "is this still your number?" check when the phone remembers one.
2. `postListing` use case in one transaction (`12` §4.3); phone encryption; listing limits; a test that a repeated `clientTurnId` posts one listing, not two.
3. Buyers, for real: `(staff)` route group with `<ClerkProvider>`, `/sign-up` and `/sign-in`, `clerkBuyerIdentity` adapter + fake, the buyer profile form (`PUT /api/v1/buyers/me`), then the `/buyer` board: live refresh (poll every 2 s), no phone numbers on the board, "interested" for approved buyers only, recorded against the buyer. Load the `clerk-nextjs-patterns` skill first.
4. `/admin` (admin role): list of pending buyers with Approve. Posted screen for the farmer: how many approved buyers can see the listing, and the interested buyer's card on the next visit. `farmers` record created at first posting.
5. Rate limiting and all request limits from `06-SECURITY-AND-SCALE.md`; security headers; Inngest functions `listings-expire` and `traces-purge`.
6. Accessibility and touch-target review with `ui-ux-pro-max`; motion polish with `emil-design-eng`.

Acceptance
- Full demo script steps 1–7 pass five times in a row on a phone.
- A buyer account created through the normal sign-up, then approved in `/admin`, sees a new listing within 3 s on a second device and can reveal the number; a buyer not yet approved cannot.
- Security checklist items for limits, masking, sign-in and headers pass; `/app` makes no request to Clerk and its bundle size is unchanged by this phase.

---

## Phase 4 · Admin trace, measurement, hardening

> Part B: tasks 2–4 and 8 move to B7; the rest stands for `/app`.

Goal: demo script step 8, and real numbers for the dossier.

Tasks
1. `/admin` trace: recent turns, live, each opening into the step-by-step timeline with milliseconds (`03`).
2. `geminiStt` adapter; `eval/` scripts for recognition, intent, end-to-end success, latency and cost (`05-VOICE-PIPELINE.md` §8).
2a. Onboarding numbers from `sessions` and `turns`: share of first visits that hear a first answer (published benchmark 37–59%, `RESEARCH.md` §11), share that complete a voice turn, and time to the first price.
3. Run the evaluation on your Samastipur clips; add mis-hearings to `crop_aliases`; re-run; write `eval/RESULTS.md` with before/after.
4. Choose the STT vendor from the results and set it in `container.ts`.
5. `web-perf` audit on a throttled mid/low-end profile; fix until the budgets in `01-MVP-SCOPE.md` and `12` §5 are met, including the demo script on the slowest 3G preset. Also score the evaluation clips down-sampled to 8 kHz and report it as an approximation of a phone line (D26).
6. Full security checklist; run `security-review`.
7. Point `speak-yield.vercel.app` at this project. Keep the old deployment reachable under another URL in case of rollback.
8. Standby: Lightsail instance in Mumbai, Dokploy installed and locked down (`06`), app created from the GitHub Container Registry image with env set in Dokploy, HTTPS on its domain, `deploy-standby.yml` workflow, the standby domain added in Clerk. Check `/api/health` and the demo script on the standby link.

Acceptance
- `eval/RESULTS.md` has: clip count and speakers, word error rate and slot accuracy per vendor, intent accuracy (rules-only vs with model), share of turns handled by rules, task success, latency median and 90th percentile, cost per query.
- All of `01-MVP-SCOPE.md` "definition of done".
- A push to `main` updates both the Vercel link and the standby link without manual steps.

---

## Phase 4L · Landing page (बारह किलोमीटर)

Goal: the approved landing page at `/`, faithful to the reference, without slowing `/app`.

Tasks
1. Read `10-LANDING-PAGE.md` and open `design/landing2/barah-kilometre.html` in a browser. Port it to `src/app/page.tsx` plus one client component for the road; keep the markup, SVG frieze, copy and breakpoints.
2. Self-host Yatra One and Mukta with `next/font`; install `gsap` and import it only in the landing client component (use `useGSAP` for setup and cleanup).
3. Copy the five photographs to `public/landing/` and serve them through `next/image`.
4. Wire the doorstep Ask line to the app's price endpoint (market, date, source). The Compare and Sell lines on the landing page are an illustration of the conversation and keep their नमूना stamp; if the price endpoint fails, the Ask line falls back to the stamped illustration too.
5. Point "Open the app" to `/app`, "Join as a buyer" to `/buyer`, "See how it works" to `/faq`.
6. Search and answer-engine work from `12` §1–3: metadata, canonical, `sitemap.ts`, `robots.ts`, JSON-LD, share image, `noindex` rules, the plain `/faq` page, `/llms.txt`. Validate the structured data.
7. Run `ui-ux-pro-max` and `web-perf` passes; fix until the acceptance list passes.

Acceptance
- All seven items under "Budgets and acceptance" in `10-LANDING-PAGE.md`, with evidence for each (screenshots, Lighthouse report, build size before and after).

Prompt for Opus
> Read `CLAUDE.md`, `docs/10-LANDING-PAGE.md` and `docs/09-DECISIONS.md` (D9, D15). Do Phase 4L from `docs/07-PHASE-PLAN.md`. The design is approved: port `design/landing2/barah-kilometre.html` faithfully, do not propose a new direction. Load the skills listed at the end of doc 10. Report evidence for each acceptance item and say which ones need a physical phone.

---

## Phase 4A · Farmer app as a call with the AI agent (D47)

Goal: `/app` in the landing page's identity, shaped as a call with the AI agent, with the five-scene story; nothing about turns, prices or the tap path changes.

Tasks
1. Read `13-APP-CALL-DESIGN.md` and open `design/app-call/call.html`. Tokens and fonts: the D44 tokens, Bakbak One and Akshar on `/app`; remove Yatra One and Mukta.
2. The call parts (head, said-cards, controls, crop chips, grain text, tarp) and every screen in `13`'s table; delete the Mithila art.
3. The story: five scenes from `13`, re-recorded with `pnpm tts:pregenerate`; the landing page's mic clip and its subtitles follow the new scenes 2–3.
4. Tests: the story, the tap path, layouts, and no button label overflowing or wrapping at 320 and 360 px.

Acceptance
- Every item under "Done when" in `13`, with screenshots at 360 × 640, 768 × 1024 and 1440 × 900, and a note of what needs a physical phone.

---

## Phase 5 · Pitch assets and the Stage 2 form

Tasks
1. Field proof: have family in Samastipur open the link and use it, starting from a phone that has never opened it, introduced by a helper using the two-to-three minute script in `03` (include women; note where each person got stuck); record their phone screen and, with consent, their faces and voices. Even two minutes of a real farmer using it outweighs any polish.
2. Export drawings for form point 3: architecture diagram, dialogue state diagram, screen map, database diagram (generate from the code and docs; put them in one PDF).
3. Fill `08-STAGE2-DOSSIER-AND-VIDEO.md` slots with measured numbers; paste into the form.
4. Record the 5-minute video to the storyboard in `08`.
5. Build the supporting dossier (PDF, under 20 MB): drawings, `eval/RESULTS.md`, price-coverage note, cost sheet, interview record.

Acceptance
- Video ≤ 5:00, uploaded unlisted, link opens in a private window.
- Live link and repository link open without login from another network (`/`, `/app`, `/faq`); anyone can sign up at `/buyer`.
- Every number in the form appears in `eval/RESULTS.md` or the deck.

---

## If time runs short (cut in this order, never cut the tap path or honesty labels)

0. Standby server (Phase 4, task 8): Vercel alone is enough to submit; keep the Dockerfile
1. Landing page port (Phase 4L): if cut, serve the reference file `design/landing2/barah-kilometre.html` as a static page at `/` with its fonts and GSAP files copied locally
2. Offline price cache (Phase 2, task 5)
3. Live updating on the `/admin` trace (a refresh button is enough)
4. Second STT adapter (then report one vendor's measured numbers only)
5. Model fallback (rules-only still completes the demo script)
