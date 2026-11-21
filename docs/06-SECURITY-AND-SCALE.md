# 06 · Security, privacy and scale

## What we protect

1. Our paid API keys (Sarvam, Anthropic, Gemini) and service secrets (Clerk, Inngest, blob store, database) — abuse costs money and can take the demo down on jury day.
2. Farmers' phone numbers on listings.
3. Integrity of prices and listings (a wrong price harms a real sale).
4. Availability of the demo link.
5. *Part B (D48–D50):* every role's phone number; payout details (UPI IDs); the integrity of offers, deals, delivery jobs and payment marks (a wrong amount or a swapped UPI ID takes a farmer's money); call transcripts; the agent's tool endpoint and our Sarvam spend.

## Part B threats and controls (each control lands in the phase that builds the feature; checked in B7)

| Threat | Control |
|---|---|
| Someone calls `/api/v1/agent/…` directly to read data or change offers | Bearer token known only to Sarvam (a secret, rule 16), compared in constant time; Sarvam's published egress addresses noted in `config.ts` for logging; no browser cookie accepted on these routes; per-number and global rate limits; every call logged |
| Forged post-call webhook | HMAC signature verified before parsing; unique `interaction_id`; unknown or replayed events dropped |
| The hosted model says a wrong price or amount (D49) | `say` sentences from `core/replies`; tools take words, not numbers; read-back plus confirm token for every change to money; the transcript number check, with the trial paused on a price or amount mismatch |
| Spoofed caller number (someone calls as a buyer and changes their offers) | Changes to money need the spoken read-back and yes; a single change is capped at ±20%; every change is recorded with its call id and shown to the buyer on the website with a "not me" button that withdraws it and alerts an admin; a buyer can turn voice changes off |
| Payout account swapped to someone else's UPI ID | A change to a payout account is confirmed by an agent call to the owner's number, notified to the owner, and blocked for 24 h on a deal already awaiting payment; the payer's screen shows the payee's name as the UPI app will |
| False "paid" or "received" marks | Both marks recorded with time and actor; a mismatch older than a set time goes to an admin; we never claim a payment was verified |
| Malicious QR uploads (B6) | Images only, size cap, magic bytes, decoded in memory, preferably no image kept (D50 a); `security-review` before merging |
| A delivery partner grabs jobs they cannot serve | Only approved partners; jobs shown only inside the partner's service area and capacity; one active job at a time in the trial; an admin can reassign |
| Phone numbers leak between users | Shown to the other side only after a deal is confirmed, and only that deal's numbers; never in logs, traces, tool `data` or the board; passed to Sarvam only as a transfer or call target |
| Sarvam spend runs away (a loop of outbound calls) | Outbound calls only from the dispatch function, one attempt per (deal, buyer), a daily cap on outbound calls in `config.ts`, Sarvam plan concurrency limits |

## Threats and controls (Part A)

| Threat | Control |
|---|---|
| Keys leak to the browser or the repo | Keys only in server env; `composition/env.ts` is the single reader; no `NEXT_PUBLIC_` secrets (Clerk's publishable key is the one allowed `NEXT_PUBLIC_` value; it is public by design); `.env*` git-ignored and listed in `.dockerignore`; no secret in the Docker image or in workflow files (GitHub Actions secrets and Dokploy env only); secret scanning in CI (gitleaks); rotate all keys after the challenge and immediately if ever pasted anywhere |
| Someone scripts `/api/v1/voice/turn` to burn credits | Session required; fixed-window limits per session (20 turns / 10 min) and per IP (60 / 10 min); audio ≤ 1 MB and ≤ 15 s (checked before any vendor call); daily global spend cap: a counter that switches the app to tap-only mode when the day's turn budget is used; vendor-side usage limits set low |
| Malicious or malformed uploads | Accept only `audio/webm` and `audio/mp4`; check magic bytes; never write uploads to disk; stream to the vendor from memory; reject everything else with 400 |
| Prompt injection through speech ("ignore your instructions…") | The model's only output is a small enum-constrained JSON; it cannot call tools, see keys, or write speech; output validated with Zod; prices and all spoken text come from code and database |
| Invented or wrong prices | The model never produces numbers; every price row stores source and date; UI and speech state both; there are no sample prices: no real price means the app says so |
| Fake listings / spam | Explicit yes + phone number required; per-farmer listing limit (3 per day); the buyer board needs a signed-in buyer; listings expire after 7 days (Inngest job). Fake buyers: anyone may sign up, but only buyers an admin has approved can see a farmer's number |
| Phone numbers exposed | Stored encrypted (AES-GCM, key in env); masked on the buyer board until the buyer taps "interested" (which is logged against the signed-in buyer); never in logs or traces; never sent to the model |
| Cross-site attacks | Same-origin API, `SameSite=Lax` httpOnly session cookie, JSON content-type checks on POST, strict Content-Security-Policy (self only; no inline scripts except Next's nonce; `media-src` also allows the blob store host; Clerk's hosts are allowed only on the `(staff)` routes), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy: microphone=(self)` |
| SQL injection | Drizzle parameterised queries only; no string-built SQL |
| Job or admin endpoints called by outsiders | `/api/inngest` accepts only requests signed with Inngest's signing key (the SDK verifies); `/buyer` needs a signed-in buyer, revealing a number needs an approved buyer, and `/admin` with `/api/v1/admin/…` needs the `admin` role; all checked on the server in every handler, not only in the page |
| Standby server taken over | Lightsail firewall opens only 80 and 443 to the world; SSH by key only and limited to our addresses; the Dokploy panel is not left open to the internet (firewall or its own login with a strong password and 2FA); the container runs as non-root; system updates on |
| Dependency risk | `pnpm-lock.yaml` committed; `pnpm audit` in CI; few dependencies on purpose; pinned base image |
| Outage of a vendor during the jury's visit | Timeouts and fallbacks per call (see `02`); second STT adapter; cached speech; last-known prices; tap path for everything; the standby copy on Lightsail if Vercel itself is down; `/api/health` to check before recording the video |

## Environment variables (keep them few)

`.env.example` at the project root is the single list. Copy it to `.env.local`, fill in real values, and the app runs against real services.

| Variable | Needed for | Required |
|---|---|---|
| `DATABASE_URL` | Neon Postgres (app and migrations). Production's address lives only in Vercel (and Dokploy); `.env.local` points at the Neon `development` branch, so local runs and tests never write to the live database (D39) | yes |
| `SARVAM_API_KEY` | speech-to-text and text-to-speech | yes |
| `ANTHROPIC_API_KEY` | intent fallback when rules miss | yes |
| `DATA_GOV_API_KEY` | daily mandi price feed | yes |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk in the browser (public by design) | yes |
| `CLERK_SECRET_KEY` | Clerk on the server | yes |
| `BLOB_READ_WRITE_TOKEN` | cached speech in Vercel Blob | yes |
| `PHONE_ENCRYPTION_KEY` | encrypting and hashing farmers' phone numbers | yes |
| `INNGEST_SIGNING_KEY` | verifying Inngest's calls | deployed copies only; not needed with the local dev server |
| `GEMINI_API_KEY` | second speech vendor in the evaluation script | no (Phase 4 evaluation only) |
| `RESEND_API_KEY` | the landing page's early-access form emails each request to support@speakyield.tech (D44); the domain must be verified in Resend | no (without it the form says it cannot send and shows the address) |
| `SARVAM_AGENT_API_KEY` | the phone agent's outbound calls (Sarvam Voice Agents key, `X-API-Key`; separate from the speech key, D49 g) | no (without it, website registration says the call cannot be placed) |
| `SARVAM_AGENT_TOOL_TOKEN` | the bearer token Sarvam sends to `/api/v1/agent/…`; made by us, stored in Sarvam's Secrets | no (without it every agent tool answers 503) |
| `SARVAM_WEBHOOK_SECRET` | verifying Sarvam's signed post-call webhook (`whsec_…`) | no (without it the webhook answers 503) |
| `AGENT_WEBHOOK_BASE_URL` | a per-deployment address, not a secret: the `https://host` Sarvam sends an outbound call's result to | no (unset, the site's primary address is used; set it only on a preview being tested) |

Rules:
1. **No variable for anything that is not a secret or a per-deployment address.** Feature switches, the active speech vendor, limits, model IDs, the site's public address and Clerk's page paths are constants in code (`src/composition/config.ts`).
2. **One variable per service.** One phone key is used for both encryption and the lookup hash (two keys derived from it in code). One database address is used for the app and for migrations.
3. **Adding a variable needs three edits in the same commit:** `composition/env.ts` (Zod), `.env.example` (name, empty value, one-line comment saying where to get it), and the table above. A unit test compares the names in `.env.example` with the `env.ts` schema and fails on any difference.
4. `.env.example` is committed and never holds a real value. `.gitignore` ignores `.env*` except `.env.example`.
5. Variables the host sets by itself (`VERCEL`, `NODE_ENV`) are read in `env.ts` but are not listed in `.env.example`.
6. Verify in the Inngest docs that cron-only functions need no event key; if they do, add `INNGEST_EVENT_KEY` by rule 3.

## Privacy (Digital Personal Data Protection Act, 2023 — design to it now)

- **Collect the minimum:** from a farmer, no name and no password; a phone number only when the farmer posts a listing, after hearing why ("ताकि ख़रीदार आपको फ़ोन कर सके"). That number is the farmer's record. From a buyer: name, town, phone, crops and an optional GSTIN, given at sign-up.
- **Notice and consent for the phone number (version 1):** before the keypad the app says and shows why the number is needed, who will see it, that it does no harm and costs nothing, and that it can be removed. The farmer agrees by ticking one large box, which starts unticked; the notice version and time are stored on the farmer's record. A tick is a clear affirmative act and is easy to prove, which a spoken yes is not. The village helper explains the same thing in person. The data protection rules on notice and consent start on 13 May 2027 (`RESEARCH.md` §11.2); before then, add a Hindi notice page with a link for withdrawal and have a lawyer check the wording.
- **What the phone remembers** (story seen, village, the farmer's number) stays on that phone and is never shown on the home screen; the number is confirmed aloud before reuse because phones are shared.
- **Transcripts are seen only by admins** (`/admin`), and are deleted after 30 days.
- **Voice is not stored.** Audio is held in memory for the request and discarded. Only the transcript and timings are kept for the trace.
- **Clips for evaluation** are collected separately with spoken consent and kept outside the app database.
- **Spoken notice** in the welcome: what the app does with what you say, in one sentence. A "मेरा नंबर हटाइए" path removes a listing and its number.
- Session IDs are random and not linked to identity. Traces are deleted after 30 days.

## Pre-release security checklist (tick in Phase 4)

- [ ] `grep` the built client bundle for every key prefix: nothing found
- [ ] Limits verified with a script: 21st turn in 10 min → 429; 2 MB upload → 400; 20 s clip → 400
- [ ] Buyer board signed out → 401; board response contains no phone numbers; "interested" by a pending buyer → 403; `/admin` and its API without the admin role → 403
- [ ] Unsigned request to `/api/inngest` is rejected
- [ ] `/app` network log shows no request to Clerk; Clerk code absent from the `/app` bundle
- [ ] Docker image holds no `.env` file and no key (inspect the layers); Dokploy panel and SSH not reachable from another network
- [ ] Headers present (CSP, Permissions-Policy, etc.) on `/`, `/app`, `/buyer`, `/admin`
- [ ] `.env.example` lists exactly the variables `composition/env.ts` reads (the test passes), with no values
- [ ] Injection test set (10 spoken-style attacks as text into the intent step) → all return valid enum output
- [ ] Vendor dashboards have usage caps
- [ ] Run the `security-review` skill on the full diff and resolve findings

## Scale path (say this in the dossier; build only the first column now)

| Concern | Prototype (now) | Pilot: 200 farmers | District and beyond |
|---|---|---|---|
| Compute | Stateless Vercel functions, Mumbai; the same app as a container on Lightsail as standby | same | more containers behind a load balancer; core is framework-free |
| Database | Neon, one branch | add read replica if needed; nightly backup | partition `prices` and `turns` by month |
| Prices | Daily Inngest job into `prices` | add FPO-reported haat prices (new `PriceSource` adapter) | more states: only seed data changes |
| Speech cost | Reply cache by hash; rules before model | pre-generate each day's price sentences in an Inngest step after the refresh | self-hosted open models (IndicConformer, Parler-TTS) behind the same ports |
| Channels | Web | WhatsApp voice-note adapter calls the same `handleVoiceTurn` | phone-call adapter |
| Load | — | 200 farmers × 20 queries/month ≈ 130 turns/day: trivial | 10,000 farmers ≈ 6,700 turns/day ≈ a few per minute at peak; vendor rate limits become the constraint → queue + cached replies |
| Observability | `turns` table, `/api/health` | error alerts, daily accuracy sample | dashboards per district |
