# SpeakYield prototype — start here

This folder is the complete plan, from the Stage 2 prototype to the end product (D48–D50). Build inside `C:\code\seva-first\prototype\`. Every build session should read `../CLAUDE.md` first (it is loaded automatically), then the doc for the phase being built.

## What we are building, in one paragraph

A Hindi voice-first selling platform for Samastipur farmers, on one database with four roles and two channels (D48). A farmer calls our phone agent (Sarvam Voice Agents for the trial, D49) or opens `/app` on a cheap Android phone, hears mandi prices and live buyer offers with their source, and sells a crop by talking: the agent finds the buyer who leaves the most money in the farmer's hand after deductions and delivery, calls that buyer, and puts the two on one call. Buyers sign up on the website, are approved by an admin, and keep their offers current by tapping or by telling the agent at any hour; they mark themselves available for calls or get notifications only. Delivery partners sign up, accept pickups and mark them delivered, at a fixed admin-set rate the farmer pays. Money moves directly between users by UPI; SpeakYield never holds it (D50). It is a real product, not a staged demo: nothing is seeded, and the admin screen shows every real turn and call (D27). The phase plan is Part B of `07`; Part A (Phases 0–4A) built the price-by-voice web app it starts from.

## Reading order

| Doc | What it decides | Read before |
|---|---|---|
| `01-MVP-SCOPE.md` | The demo script, what is in and out, definition of done | anything |
| `02-ARCHITECTURE.md` | Stack, layers, SOLID rules, folder layout, request flow | Phase 0 |
| `03-UI-UX-DESIGN.md` | Tokens, screens, states, motion, responsiveness, the admin screen | Phase 1 UI work |
| `04-DATA-AND-API.md` | Database schema, seed data, HTTP endpoints, net-price formula | Phase 0–3 |
| `05-VOICE-PIPELINE.md` | Recording, STT, parsing, dialogue states, reply templates, TTS, latency budget, evaluation | Phase 1 |
| `06-SECURITY-AND-SCALE.md` | Threats and controls, privacy, rate limits, how it scales | Phase 0 and Phase 4 |
| `07-PHASE-PLAN.md` | Phases, tasks, acceptance checks, the prompt to give Opus for each phase | every session |
| `08-STAGE2-DOSSIER-AND-VIDEO.md` | Draft answers to the 9 form points, what to measure, 5-minute video storyboard | Phase 5 |
| `09-DECISIONS.md` | Why each engineering choice was made (short records) | when tempted to change a choice |
| `10-LANDING-PAGE.md` | The approved landing page (बारह किलोमीटर): story, tokens, motion, budgets | Phase 4L |
| `11-SKILLS-GUIDE.md` | Which Claude Code skill to load for which task, and which to leave alone | every session |
| `12-WEB-AND-DATA-STANDARDS.md` | URL slugs, search and AI visibility, API versioning, no N+1 queries, transactions, weak-network budgets | Phase 0, and Phase 4L for search |

## Ground truth to stay consistent with

- Deck: `../../SpeakYield_SEVA_FIRST_2026.pptx` (13 slides). The prototype must show what slides 6–8 promise.
- Research and sources: `../../RESEARCH.md` (§3 technology, §7 audit of the old prototype, §8 voice-first design rules, §10 farmer interviews).
- Stage 1 answers: `../../FORM_ANSWERS.md`.
- Numbers already stated publicly and not to be contradicted: ₹7.05 per farmer per month; TRL 3 entry, TRL 6 target; 75-day plan tasks and milestones; ₹82,499 budget.

## Three rules that protect the ranking

1. **Nothing shown is fake.** Every price carries a date and a source. There are no sample prices, no seeded buyers and no demo accounts; where real data is missing the app says so. A juror who probes must find the product more honest than expected, never less.
2. **The demo path cannot fail.** Every voice step has a tap path; every external call has a timeout and a fallback; the last good prices are stored locally.
3. **Measure, then claim.** Stage 2 asks for calculations and "demo key highlights". Phase 4 produces real numbers (latency, recognition accuracy on our own clips, intent accuracy) and the dossier quotes only those.

## Before the first build session (you, about 45 minutes)

1. Register at data.gov.in and generate an API key (free) for the mandi price resource.
2. Create a Neon project (Postgres). Copy the connection string.
3. Create a Clerk application, an Inngest account and a Vercel Blob store (in the Vercel project). Install pnpm (`corepack enable`) and Docker Desktop.
4. Put keys in `prototype/.env.local` only — never in chat, never committed:
   `SARVAM_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `DATA_GOV_API_KEY`, `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `BLOB_READ_WRITE_TOKEN`, `PHONE_ENCRYPTION_KEY`. Copy `.env.example` to `.env.local` and fill these in; that file is the full list (`INNGEST_SIGNING_KEY` is for deployed copies only, `GEMINI_API_KEY` only for the Phase 4 evaluation).
   The AWS Lightsail instance and Dokploy are not needed until Phase 4.
5. Decide where the old prototype's code lives. This plan is a fresh build (see `09-DECISIONS.md`, D1); at the end, point `speak-yield.vercel.app` at the new project so the URL already on the deck stays valid.
6. Choose the person in the village who will help farmers through their first use, and walk them through the two-to-three minute script in `03` "First visit". (Photographs for the story are not needed for version 1; it uses animated drawings, replaced with real photographs after launch.)
7. Record 20–30 short Hindi clips from family in Samastipur over WhatsApp (ask a price, ask where to sell, say a listing). These become the evaluation set in Phase 4 and are the best evidence you can show.
