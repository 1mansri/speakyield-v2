# 02 · Architecture

## Stack

| Concern | Choice | Note |
|---|---|---|
| App | Next.js (App Router) + TypeScript (strict), one deployable | Farmer UI, buyer board, admin screen and API in one project |
| Package manager | pnpm (version pinned in `packageManager`) | `pnpm-lock.yaml` committed; CI installs with `--frozen-lockfile` |
| Hosting (primary) | Vercel, functions pinned to Mumbai (`bom1`) for now | The public link on the deck; pull requests get preview URLs. `bom1` against `sin1` (next to the database) is being measured (D35) |
| Hosting (standby) | The same app as a Docker image on AWS Lightsail (Mumbai), run by Dokploy | Second live copy on the same database for jury day; also proves the app is not tied to Vercel (D19) |
| CI/CD | GitHub Actions | Checks on every push; on `main`, builds the image and triggers the Dokploy deploy. Vercel deploys through its own Git integration |
| Database | Neon Postgres in AWS Singapore (`ap-southeast-1`) + Drizzle ORM over `pg` (TCP pool) | Neon has no Mumbai region. `pg` gives interactive transactions on Vercel and in Docker (D31) |
| Background jobs | Inngest | Price refresh, clean-up, offer expiry and deal dispatch (calling buyers in turn); never in a turn or an agent tool call (D17, D48 j) |
| Sign-in | Clerk, for buyers, delivery partners and admins | Farmers are identified by phone number, confirmed by caller ID or by an agent call, never by Clerk; Clerk code must not load on `/app` (D10, D18, D48 c) |
| Phone agent | Sarvam Voice Agents (trial), on a number rented from Sarvam | Sarvam's hosted model talks; our `/api/v1/agent` tools supply every fact and number; outbound calls and call transfer through Sarvam (D49) |
| Notifications | `Notifier` port: in-app list with a sound, web push, email (Resend) | SMS after DLT registration (D48 i) |
| Payments | None processed: UPI link or QR shown, "paid" and "received" recorded | SpeakYield never holds money (D50) |
| Audio storage | Blob storage (Vercel Blob) behind an `AudioStore` port | Cached spoken replies; the hash → URL index stays in Postgres (D20) |
| Offline | IndexedDB for last-known prices + one small hand-written service worker | Scope `/app` only; no PWA library (D21) |
| Speech-to-text | Sarvam (primary) behind a port; Gemini audio as second adapter | Chosen by measurement in Phase 4 |
| Understanding | Rules and lexicon first; Claude Haiku (`claude-haiku-5-5`) only when rules fail | Structured output only; load the `claude-api` skill before writing this adapter |
| Text-to-speech | Sarvam Bulbul, replies cached by text hash in blob storage | Verify current model IDs in Sarvam docs before coding |
| Prices | data.gov.in Agmarknet: daily resource `9ef84268-d588-465a-a308-a864a43d0070` (today's rows only) and history resource `35985678-0d79-46b4-9ed6-6f13308a1d24` (filterable by date), pulled daily into our DB | Never called during a farmer's request. Prices are rupees per quintal (D32) |
| Distances | Computed once at seed time with the public OSRM demo server, stored in DB | No routing call at request time |
| Validation | Zod at every boundary | |
| Tests | Vitest (core; adapters against an in-process PGlite), Playwright (smoke) | Adapter tests share one PGlite instance (D34) |
| Styling | Tailwind CSS with our tokens; no component library on the farmer path | Keeps JavaScript small |

## Shape: ports and adapters (this is how SOLID is enforced)

```
src/
  core/                     # pure TypeScript. No Next, no fetch, no SQL, no env.
    domain/                 # Crop, Market, Price, Listing, Buyer, Money, Quantity (value objects)
    ports/                  # interfaces only (see below)
    dialogue/               # state machine: (state, intent) -> (state, effects)
    understanding/          # lexicon matcher, number/unit parser, rule-based intent parser
    pricing/                # netInHand(), rankOptions()  — pure functions
    replies/                # Hindi reply templates -> { speech, card }
    usecases/               # handleVoiceTurn, handleTapTurn, postListing, listOpenListings, refreshPrices
  adapters/
    stt/      sarvamStt.ts  geminiStt.ts
    tts/      sarvamTts.ts  cachedTts.ts (decorator)
    audio/    vercelBlobAudioStore.ts
    llm/      claudeIntent.ts  geminiIntent.ts
    prices/   agmarknetSource.ts
    db/       schema.ts  priceRepo.ts  listingRepo.ts  sessionRepo.ts  traceRepo.ts ...
    auth/     clerkBuyerIdentity.ts          # the only file that imports Clerk's server SDK
    jobs/     inngestClient.ts  functions/   # thin: each function calls one use case
    system/   clock.ts  ids.ts  logger.ts
  composition/
    container.ts            # the only place adapters are constructed and wired to use cases
    env.ts                  # the only place process.env is read (Zod-validated)
  app/                      # Next.js routes: thin. Parse -> call a use case -> serialise.
    page.tsx (landing, D15)  app/ (farmer)
    (staff)/                # route group with its own layout: the only place <ClerkProvider> is mounted
      buyer/  admin/  sign-in/  sign-up/
    api/v1/…  (session, voice/turn, tap/turn, prices, listings, buyers/me, admin/…)   # versioned app API (D22)
    api/inngest  api/health                                                     # not versioned: vendor webhook and status
    sitemap.ts  robots.ts  faq/                                                 # search and answer-engine files (doc 12)
  ui/                       # components, hooks (useRecorder, useAudioQueue, useTurn), content
public/sw.js                # service worker, scope /app
eval/                       # clips, utterance sets, scripts, RESULTS.md
drizzle/                    # migrations, seed
Dockerfile  compose.yaml    # production image (Next standalone output) and a local run of it
.github/workflows/          # ci.yml, deploy-standby.yml
```

### Ports (interfaces in `core/ports`)

```ts
SpeechToText   { transcribe(audio: AudioClip, hint: SttHint): Promise<Transcript> }
IntentModel    { extract(text: string, context: DialogueContext): Promise<Intent> }   // LLM fallback only
TextToSpeech   { synthesize(text: string, voice: VoiceId): Promise<AudioAsset> }
AudioStore     { put(hash: string, audio: AudioAsset): Promise<AudioUrl> }            // blob storage
BuyerIdentity  { current(): Promise<BuyerActor | null> }                              // who is signed in, and their role
PriceSource    { fetchDaily(date: IsoDate, state: string): Promise<RawPrice[]> }      // used by the daily job only
PriceRepo      { latestFor(crop, market): Promise<Price|null>; upsertMany(...) }       // upsertMany is one statement, idempotent
MarketRepo     { optionsFor(village, crop): Promise<MarketOption[]> }                 // markets + distance + latest price in ONE query (no N+1)
UnitOfWork     { run<T>(work: (repos: TxRepos) => Promise<T>): Promise<T> }           // one database transaction (doc 12 §4)
ListingRepo    { create(...); openListings(); markInterest(...) }
BuyerRepo      { matching(crop, village): Promise<Buyer[]> }
SessionRepo    { load(id); save(session) }
TraceSink      { record(turnTrace) }
Clock, IdGenerator, Logger
```

Added in Part B (D48–D50), each with an in-memory fake and a shared contract test:

```ts
CallPlacer       { placeCall(to: PhoneRef, purpose: CallPurpose, vars: AgentVars): Promise<CallAttemptId> }  // Sarvam instant outbound
Notifier         { notify(actor: ActorRef, note: Notification): Promise<void> }     // in-app + web push + email, each an adapter
StaffIdentity    { current(): Promise<StaffActor | null> }                          // replaces BuyerIdentity: buyer | partner | admin
FarmerIdentity   { fromCaller(phone): Promise<FarmerRef | null>; fromCookie(token): Promise<FarmerRef | null> }
OfferRepo, DealRepo, DeliveryJobRepo, PaymentRepo, PayoutAccountRepo, ConfirmationRepo, AgentCallRepo
```

### How each SOLID principle shows up (use these words in the dossier)

- **Single responsibility:** a route handler only translates HTTP; a use case only orchestrates; `netInHand` only calculates; each adapter talks to one vendor.
- **Open/closed:** a new channel (WhatsApp, phone call) or a new speech vendor is a new adapter file plus one line in `container.ts`. Core code does not change. New intents are added to a registry of handlers, not to a growing `switch`.
- **Liskov substitution:** every adapter passes the same contract test suite as its fake (`adapters/**/contract.test.ts`), so Sarvam, Gemini and the in-memory fake are interchangeable.
- **Interface segregation:** small ports per need (`PriceRepo.latestFor` is separate from `PriceSource.fetchDaily`); UI hooks expose only what a screen uses.
- **Dependency inversion:** `core/` imports nothing from `adapters/` or `app/`. An ESLint boundary rule fails the build if it does.

## One voice turn, end to end

```
Phone                      Vercel function (bom1)                         Outside
tap mic → record (≤15 s)
auto-stop on silence
play "सुन लिया" earcon ─┐
POST /api/v1/voice/turn ───┼→ validate (size, type, session, rate limit)
 (audio blob, sessionId)│  SpeechToText.transcribe ───────────────────→ Sarvam STT
                        │  understanding: lexicon + rules  ── miss ──→ Claude Haiku (JSON intent)
                        │  dialogue.step(state, intent) → effects
                        │  effects run use-case steps:
                        │     PriceRepo / MarketRepo / pricing.rankOptions / ListingRepo   (Postgres)
                        │  replies.render(effect result) → { speechText, card }
                        │  ttsHash = sha256(voice + speechText); row in tts_cache? → its blob URL
                        │     else TextToSpeech ─→ Sarvam TTS, then AudioStore.put ─→ blob storage
                        │  TraceSink.record(timings, transcript, intent)   (no farmer audio stored)
card renders ←──────────┴─ 200 { transcript, card, audioUrl:<blob URL>, nextActions, trace }
audio plays ← GET <blob URL>   (immutable, CDN-cached)
```

Design points:
- The LLM never produces words the farmer hears and never produces a number. It returns only `{intent, crop?, quantity?, unit?, market?}` from fixed enums. All speech comes from templates filled with database values.
- The dialogue machine is a pure function, so every path (including errors) is unit-tested without audio.
- Tap turns (`/api/v1/tap/turn`) enter the same use case after the "understanding" step, so voice and tap cannot drift apart.
- A timeout budget wraps each external call (STT 6 s, LLM 3 s, TTS 4 s). On STT failure → ask to tap. On LLM failure → treat as unknown → tap choices. On TTS failure → show the card with a "🔁 सुनिए" retry; the turn still succeeds.

## Built for the phone-call channel (the product vision, D26)

The long-term product is a phone call: a farmer rings a number (or gives a missed call and is rung back) and talks to the assistant on any phone, with no data and no app. The web app is the first channel, not the last. It is not built in Stage 2, but these rules apply from Phase 0 so that a call is an adapter and not a rewrite:

1. **Speech stands alone.** Every reply's `speech` must make full sense with no screen. The `card` only repeats it. Test: read the speech text aloud with the screen covered.
2. **Choices are data, not screens.** A use case returns `choices[]` (id, spoken label, picture). The web shows picture tiles; a call reads them as "परवल के लिए एक दबाइए" and takes the keypad digit. The tap path and the keypad path are the same input to the dialogue.
3. **The channel is a field, not an assumption.** `sessions.channel` is `web` | `whatsapp` | `call`, and `turns.input` is `voice` | `tap` | `keypad`. A session is found by its channel identity: a cookie on the web, the caller's number on a call (so a caller is never asked for their phone number).
4. **Audio is described, not assumed.** `AudioClip` carries encoding and sample rate. Phone audio is 8 kHz; nothing in `core` assumes WebM or 16 kHz.
5. **Turn time is budgeted for a call.** A caller hears silence, not a spinner. Keep rules-first understanding and cached speech; fixed fillers ("देख रही हूँ…") are pre-generated. The `SpeechToText` port stays clip-based now; a streaming port is added with the call adapter.
6. **Measure phone audio early.** Phase 4 also scores our clips down-sampled to 8 kHz, labelled as an approximation of a phone line, so the dossier states the gap honestly.

### The Sarvam trial (D49)

```
caller ──phone──▶ Sarvam number ──▶ Sarvam agent (its own STT, model and speech)
                                       │ on start: caller_context(caller's number)
                                       │ mid-call: get_price, register_farmer, quote_sale, confirm_sale,
                                       │           propose/confirm_offer_change, set_availability, respond_to_deal …
                                       ▼
                        POST /api/v1/agent/<tool>  (bearer token, Zod, ≤ 1.5 s, logged to agent_tool_calls)
                                       │  route → core use case → { ok, say (from core/replies), data }
                                       ▼
                        Postgres (the same tables the website uses)
after the call: Sarvam ──signed webhook──▶ /api/v1/agent/webhooks/sarvam → agent_calls → number check → /admin
a deal:         confirm_sale → Inngest "deal/requested" → CallPlacer (Sarvam outbound) to the best buyer
                → respond_to_deal(accept) → Sarvam call_transfer to the farmer
```

The website and the agent share every use case; the agent is one more channel, as `core` was built for. The agent's instructions and tool definitions are kept in `agent/sarvam/` with a version string and pasted into Sarvam's dashboard. If the trial ends (D49 i), a call service of our own replaces the top line and the tools stay.

## Environments and delivery

- **Vercel (primary):** `main` deploys to production (the public demo link) through Vercel's Git integration; pull requests get preview URLs.
- **GitHub Actions `ci.yml`, every push:** `pnpm install --frozen-lockfile`, typecheck, lint (with boundary rule), unit tests, build, bundle-size check for the farmer route, Playwright smoke test, secret scan, `pnpm audit`.
- **GitHub Actions `deploy-standby.yml`, on `main` after CI passes:** build the Docker image, push it to GitHub Container Registry, call the Dokploy deploy webhook. Dokploy on the Lightsail instance pulls the image and restarts the app behind its own HTTPS proxy.
- **Docker image:** multi-stage build, Next.js `output: 'standalone'`, runs as a non-root user, no secrets baked in (Dokploy injects env at run time).
- **Standby rules:** it uses the same Neon database and blob store, so both copies show the same prices and listings. Inngest is registered against the Vercel URL only, so jobs run once. Clerk needs the standby's domain added as an allowed origin. The app knows it is the standby by the absence of Vercel's built-in `VERCEL` variable, so no extra variable is needed.
- **Environment variables:** the full list is `.env.example` (nine required; the rest optional, each feature degrading without its key). Rules for adding one are in `06`.
- **Background jobs (Inngest), served at `/api/inngest` and verified by Inngest's signing key:**
  - `prices-refresh-daily`: cron at 19:00 IST → `refreshPrices` (last 3 days), then `pregeneratePriceSpeech` (retries with backoff when data.gov.in is slow).
  - `prices-refresh-hourly`: cron at half past each hour, 09:30–21:30 IST → the same two use cases for today only, so a price is heard soon after the mandi uploads it (D45).
  - `listings-expire`: daily → closes listings older than 7 days.
  - `traces-purge`: daily → deletes `turns` rows older than 30 days.
  Each function only calls a use case from the container. `pnpm prices:refresh` runs the same use case by hand; `pnpm prices:refresh --days N` reads further back once (a backfill, D33).
- `/api/health` reports database reachability and the age of the newest price.

## Sign-in boundary (Clerk)

- Farmer routes (`/app`, `/api/v1/session`, `/api/v1/voice/turn`, `/api/v1/tap/turn`, `/api/v1/prices`) never require sign-in and never load Clerk's browser code. `<ClerkProvider>` is mounted only in the `(staff)` route group layout.
- Anyone can sign up as a buyer. `/buyer` and `GET /api/v1/listings` need a signed-in buyer with a profile; the board never contains phone numbers. `POST /api/v1/listings/[id]/interest` (which reveals a farmer's number) needs a buyer whose `status` is `approved`.
- `/admin` and `/api/v1/admin/…` need the `admin` role (Clerk public metadata `{ "role": "admin" }`, set by hand in the Clerk dashboard for team members). It reaches the server through the session token claim `{ "role": "{{user.public_metadata.role}}" }` (Clerk dashboard, Sessions, Customize session token), so no Clerk API call is made per request; Clerk refreshes the token every 60 s. `src/proxy.ts` runs Clerk only on the staff paths, so the farmer app and the landing page never do (B1, measured: no Clerk request or code on `/app`). Traces are admin-only because they contain what farmers said.
- Route handlers ask the `BuyerIdentity` port (from B1 `StaffIdentity`), not Clerk directly, so `core/` and the tests never see Clerk.
- *Part B (D48):* delivery partners sign up through the same `(staff)` group and need `status = approved` before they see pickups; `/delivery` needs the partner role. Farmers never touch Clerk: a farmer is the caller's number on a call, and on the website an httpOnly cookie issued only after the agent's confirmation call. `/api/v1/agent/…` accepts only Sarvam's bearer token and is never reachable with a browser cookie.
- There are no demo accounts. At the presentation the team signs up as a buyer and uses the product as any user would (D27).

## What makes it scale later without a rewrite

Stateless functions; all state in Postgres and blob storage; the same code already runs as a container; prices read from our own table; spoken replies cached by hash (the same price sentence is synthesised once for everyone that day); the core is channel-agnostic. Details in `06-SECURITY-AND-SCALE.md`.
