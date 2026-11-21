# SpeakYield prototype — working rules

Hindi voice-first selling platform for smallholder farmers in Samastipur, Bihar, started as the Stage 2 prototype for the SEVA FIRST Innovation Challenge 2026. One database, four roles (farmer, buyer, delivery partner, admin) and two channels (a phone agent and the website) (D48). The full plan is in `docs/`; start with `docs/00-START-HERE.md` and build one phase at a time from `docs/07-PHASE-PLAN.md` (Part B is the current plan).

## Non-negotiables

1. **Scope:** build only what the current phase lists. No extra features, pages or dependencies. If something seems missing, say so and ask.
2. **Layering:** `src/core` is pure TypeScript and imports nothing from `src/adapters`, `src/app`, `src/ui`, Next.js, or `process.env`. Adapters implement ports from `src/core/ports`. Only `src/composition/container.ts` constructs adapters; only `src/composition/env.ts` reads environment variables. Route handlers are thin: parse → use case → serialise.
3. **The language model never decides a fact or a number.** In our own pipeline (`/app`) it returns enum-constrained JSON only and all speech comes from `core/replies` templates filled with database values. On the Sarvam phone agent (D49), whose hosted model does the talking, every fact it says comes from a tool reply carrying a `say` sentence rendered by `core/replies`; our code, never the model, computes every price and amount; changes to money are read back and saved only with a confirm token after a spoken yes; and every post-call transcript is checked for numbers that were not in a tool reply.
4. **Every price shown or spoken carries its source.** A mandi price carries market, date and source; a buyer's offer carries the buyer's name, the time it was set and "ख़रीदार का भाव", and an expired offer is never presented as current (D48 e). This is a real product, not a staged demo: no sample prices, no seeded buyers, offers, deals or listings, no demo accounts, no demo-only switches. Never invent data, coordinates, prices, buyers or statistics; if real data is missing the app says so, and you tell the user.
5. **Every voice step has a tap path. Every external call has a timeout and a fallback.** A vendor failure must degrade to tap-only, never to an error page.
6. **Secrets** live in `.env.local`, Vercel env, Dokploy env and GitHub Actions secrets only. Never print, log, commit or echo them, and never bake them into the Docker image. No `NEXT_PUBLIC_` secrets (Clerk's publishable key is the one allowed `NEXT_PUBLIC_` value).
7. **Farmer UI:** Hindi only (village Hindi), one action per screen, no scrolling inside a screen (the first-visit story is the one scrolling screen, and it also plays by itself), no typing of words, targets ≥ 56 px, mic 132 px, prices in large Latin digits. Follow `docs/03-UI-UX-DESIGN.md` and `docs/13-APP-CALL-DESIGN.md`: the app is a call with the AI agent on the landing page's tarp, in Bakbak One and Akshar, with prices in maize grain (D47); do not introduce another visual direction. Button labels are one or two short words that fit at 360 px without wrapping; sentences go in cards. Every route must work on phone, tablet and desktop (`docs/03` "Responsiveness"). First visit follows its "First visit" section: the farmer hears one real price by one tap before the app asks for anything, and the microphone is requested only on the first mic tap, after the explainer. No 3D or animation libraries on the farmer path. The farmer app is served at `/app`. Farmer registration on the website uses only the digit keypad, taps, voice and the camera (D48 c, D50 a). On both channels the agent confirms by conversation, never by "press 1" menus.
8. **Verify vendor APIs from current documentation** (Sarvam, including Sarvam Voice Agents, Gemini, Anthropic, data.gov.in, Neon, Vercel, Vercel Blob, Clerk, Inngest, Dokploy) before writing an adapter or config. Do not rely on memory for model IDs, endpoints, formats or limits. Load the `claude-api` skill before writing Anthropic code and `clerk-nextjs-patterns` before writing Clerk code. `docs/11-SKILLS-GUIDE.md` says which skill fits which task.

8a. **Skills are required, not advice.** Before any UI work, invoke with the Skill tool every skill in the table at the end of `docs/03-UI-UX-DESIGN.md` for that kind of work (`skill-router` first). Before a review, use `/code-review`; before pushing changes that touch uploads, auth or secrets, `security-review`. End every report with "Skills loaded:" and the list. If a skill fails to load, say so; do not skip it silently.
9. **Landing page (`/`):** the design is approved: `docs/10-LANDING-PAGE.md` (D44, the maize grain on a mandi tarpaulin, Hindi and English, early-access form). Every price on it comes from the app's database with market, date and source. The whole site follows it; `/app` takes its palette and type as a call with the AI agent (D47). three.js and GSAP stay inside the landing route and never enter the `/app` bundle.

10. **A farmer is identified by phone number, never by Clerk.** On a call it is the caller's number; on the website the number is confirmed by the agent calling it, then an httpOnly cookie (D48 c). Hearing a price never needs registering. Clerk is for buyers, delivery partners and admins only; `<ClerkProvider>` is mounted only in the `(staff)` route group and Clerk code must never reach the `/app` bundle. Clerk's server SDK is imported only in `src/adapters/auth`.
10a. **SpeakYield never holds money.** Buyers pay farmers, and farmers pay delivery partners, directly by UPI; we show the amount and a payment link or QR and record "paid" and "received", and run no gateway (D50). Payout details are stored encrypted.
11. **Background jobs go through Inngest, and only background jobs.** Inngest functions live in `src/adapters/jobs` and only call a use case. Nothing in a voice or tap turn, or in a phone-agent tool call, waits on Inngest.
12. **The app must run both on Vercel and from the Docker image.** No Vercel-only API in `core` or in use cases; anything host-specific sits behind a port.

13. **Data rules (`docs/12-WEB-AND-DATA-STANDARDS.md` §4):** app API under `/api/v1`, additive changes only; no database call inside a loop (one statement per repository method; the query-count test must pass); multi-step writes go through `UnitOfWork` in one transaction with no vendor call inside it; every write is safe to repeat (`clientTurnId`, upserts, unique constraints).
14. **Channel-neutral core:** reply speech must make sense with no screen; choices are returned as data, not as screens; nothing in `core` assumes the web, WebM or 16 kHz audio. The phone call is the intended final channel (`docs/02`, D26).
15. **Public pages follow `docs/12` §1–3:** lowercase ASCII hyphenated slugs, server-rendered text, metadata and canonical on every indexable page; `/app`, `/buyer`, `/delivery`, `/admin` and the standby copy are `noindex`.

16. **Environment variables are few and all listed in `.env.example`.** Do not add one for anything that is not a secret or a per-deployment address; use a constant in `src/composition/config.ts`. Adding one means editing `env.ts`, `.env.example` and the table in `docs/06` in the same commit.

## Conventions

- Package manager is **pnpm**. Never run `npm install` or `yarn`; never commit `package-lock.json`.

- TypeScript strict; no `any`; Zod at every boundary (HTTP, env, vendor responses, model output).
- Money as integer paise; weight as integer kg; dates as ISO strings; time through the `Clock` port.
- New intent or effect = new handler registered in a map; do not grow a `switch`.
- Every adapter has an in-memory fake and both pass the same contract test.
- Tests: Vitest for `core/` (table-driven for parsing and dialogue); Playwright for the tap-path smoke test; name tests by behaviour.
- Small files, one responsibility each; no barrel files in `core/`.
- Commit per task with a clear message; never commit failing tests.

## Commands

`pnpm dev` · `pnpm dev:jobs` (Inngest dev server) · `pnpm test` (all Vitest) · `pnpm test:unit` (core, no database) · `pnpm test:db` (adapters, in-process PGlite) · `pnpm test:e2e` (Playwright tap path against a running app; `BASE_URL` for a deployed copy) · `pnpm lint` · `pnpm typecheck` · `pnpm db:generate` · `pnpm db:migrate` · `pnpm db:seed` · `pnpm prices:coverage` (feed coverage probe → `eval/price-coverage.*`) · `pnpm prices:refresh` (`--days N` for a one-off backfill) · `pnpm prices:report` (add a real field-reported price) · `pnpm prices:freshness --since <date>` (how late each mandi's prices reach the feed → `eval/price-freshness.md`, D45) · `pnpm tts:pregenerate` (speaks the fixed phrases, crop-choice replies and the story into blob storage and writes `src/ui/content/fixedAudio.generated.ts`; needs ffmpeg for the story; re-run after changing a phrase, the story or the voice; `--story-only` rebuilds just the story, with no database call) · `python scripts/fonts-subset.py` (re-subsets the shared fonts, Bakbak One and Akshar, to the product's Hindi; run after adding Hindi text, from a venv with `fonttools`, `brotli` and `uharfbuzz`; a test fails until it is run) · `docker compose up --build` (run the production image locally). Still to add: `pnpm eval` (Phase 4).

On Windows, run Vitest from `C:\code\seva-first\prototype` with an uppercase drive letter; from a `c:\` path it fails with "failed to find the current suite".

## Verifying work

- UI changes: use the `run` skill and check at 360 × 640 for `/app` and at 1280 wide for `/buyer` and `/admin`.
- A phase is done only when its acceptance checks in `docs/07-PHASE-PLAN.md` pass; report the evidence for each check, and say plainly which checks need a physical phone and were not run.
