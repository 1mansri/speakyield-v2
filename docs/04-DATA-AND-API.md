# 04 · Data model and API

## Database (Postgres, Drizzle). Money in paise (integer); weights in kg (integer); times in UTC.

| Table | Columns (key ones) | Notes |
|---|---|---|
| `crops` | `id`, `slug`, `name_hi`, `name_en`, `agmarknet_name`, `unit_display` (`kg`\|`quintal`), `photo` | 7 rows |
| `crop_aliases` | `crop_id`, `alias`, `script` | परवल, पटल, parwal…; grows from evaluation errors |
| `villages` | `id`, `slug`, `name_hi`, `block`, `district`, `lat`, `lng` | Malti first |
| `markets` | `id`, `slug`, `name_hi`, `spoken_name_hi` (as a voice says it: no brackets), `name_en`, `agmarknet_market`, `district`, `lat`, `lng`, `kind` (`mandi`\|`haat`\|`fpo`\|`village_trader`), `fee_bps` | fee in basis points |
| `market_distances` | `village_id`, `market_id`, `road_km`, `computed_with`, `computed_at` | filled once by the seed script from OSRM |
| `prices` | `crop_id`, `market_id`, `price_date`, `min_paise_per_qtl`, `max_…`, `modal_…`, `source` (`agmarknet`\|`field_report`), `source_ref`, `fetched_at` | unique (crop, market, date, source). The feed gives rupees per quintal (the Agmarknet convention; no data.gov.in page states the unit) and we store paise per quintal |
| `transport_rates` | `id`, `label`, `base_paise`, `paise_per_qtl_km`, `free_km`, `basis` | one active row; `basis` records where the numbers came from |
| `buyers` | `id`, `clerk_user_id` (unique), `name`, `town`, `phone`, `crops[]`, `gstin?`, `status` (`pending`\|`approved`\|`blocked`), `approved_by`, `approved_at` | created when a buyer finishes sign-up; none are seeded |
| `farmers` | `id`, `phone` (encrypted), `phone_hash` (unique, keyed hash for lookup), `village_id`, `phone_verified` (bool, false for now), `consent_notice_version`, `consent_at`, `created_at` | created at a farmer's first posting; no name, no password; the consent fields record which notice the farmer ticked the box for, and when |
| `sessions` | `id` (random, 128-bit), `channel` (`web`\|`whatsapp`\|`call`), `is_first_visit` (bool, from the phone), `village_id`, `state` (jsonb dialogue state), `created_at`, `last_seen_at` | no personal data |
| `listings` | `id`, `farmer_id`, `session_id`, `crop_id`, `quantity_kg`, `village_id`, `asking_paise_per_qtl?`, `status` (`open`\|`interest`\|`closed`), `created_at` | |
| `listing_interests` | `listing_id`, `buyer_id`, `created_at` | unique (listing, buyer) |
| `turns` | `id`, `session_id`, `client_turn_id` (unique per session; makes retries safe), `input` (`voice`\|`tap`\|`keypad`), `transcript`, `intent` (jsonb), `understood_by` (`rule`\|`llm`\|`none`), `timings` (jsonb: stt, parse, llm, db, tts, total ms), `stt_vendor`, `outcome`, `response` (jsonb: the exact response sent, replayed for a repeated `client_turn_id`), `trace` (jsonb: step timings for `/admin`; never in the response), `created_at` | powers the `/admin` trace and the measurements; no audio |
| `tts_cache` | `hash` (pk), `mime`, `blob_url`, `text`, `voice`, `created_at` | index only; the audio bytes are in blob storage (D20) |
| `rate_limits` | `key`, `window_start`, `count` | fixed-window counters |

Indexes: `prices (crop_id, market_id, price_date desc)`, `listings (status, created_at desc)`, `turns (session_id, created_at)`, `market_distances (village_id)`.

Slugs, query rules (no N+1), transactions and retry safety are in `12-WEB-AND-DATA-STANDARDS.md` §1 and §4. The channel a turn came through is on its session; `turns.input` says how the farmer answered.

## Reference data (script `drizzle/seed.ts`; nothing invented, and no users, buyers, listings or prices are seeded)

- Crops and aliases: from the interviews and deck.
- Villages: Malti (Ujiarpur) plus two or three nearby census villages; coordinates from OpenStreetMap.
- Markets: Samastipur (Bazar Samiti) plus the nearest markets that actually appear in the data.gov.in feed for Bihar. **`pnpm prices:coverage` reads one week of the feed for Bihar (and 60 days for Samastipur and its neighbouring districts) and lists which markets report which of our crops; the seed's markets are chosen from that list.** Record the result in `eval/price-coverage.md` (it is evidence for the dossier's "technical gaps").
- Distances: call the OSRM demo server once per village–market pair, store `road_km`.
- Transport rate: start from the interview (₹100–200 per round trip for 12 km) and state it in `basis`. It is one data point; label the comparison "अनुमानित भाड़ा" (estimated transport).
- Buyers: none. Buyers sign up themselves; an admin approves them.
- Prices: only from the daily feed or from field reports. The evening job reads the last 3 days, and an hourly job reads today's rows from 09:30 to 21:30 IST; `prices.first_seen_at` records when each price first appeared, and `pnpm prices:freshness` reports how late each market uploads (D45). The price a farmer hears is the freshest from any market linked to the village, the nearest on a tie (D45); a new database is filled once with `pnpm prices:refresh --days 60` (D33). A field report is a real price a team member collected at a named market on a named date, added with `pnpm prices:report` and shown as "टीम द्वारा दर्ज भाव". Where no real price exists, the app says there is none. There are no sample prices.

## Net price (pure function in `core/pricing`)

```
gross      = modal_price_per_qtl × quantity_qtl
transport  = base + max(0, road_km − free_km) × quantity_qtl × rate_per_qtl_km      (0 for village trader)
fees       = gross × fee_bps / 10000
net        = gross − transport − fees
rankOptions(options) → sorted by net desc; ties → nearer first
```

Wastage is in the deck's formula; keep the parameter (default 0) and show it only when a value is field-measured. Unit tests reproduce the deck's worked example (₹19,500 / ₹20,470 / ₹21,380) so slide and code agree.

## HTTP API (all JSON unless noted; all validated with Zod; same-origin only; versioned under `/api/v1`, rules in doc 12 §4.1)

Every turn request carries `clientTurnId` (made on the phone). A repeat of the same id returns the stored response.

| Method and path | Purpose | Request | Response |
|---|---|---|---|
| `POST /api/v1/session` | start a session | `{ villageSlug?, firstVisit }` (the village comes from `/app?v=…` or the phone's memory) | `{ sessionId }` (also set as httpOnly cookie) |
| `POST /api/v1/voice/turn` | one spoken turn | multipart: `audio` (webm/opus or mp4, ≤ 1 MB, ≤ 15 s, magic bytes checked), `clientMs`, `clientTurnId` | `TurnResponse` |
| `POST /api/v1/tap/turn` | one tapped turn | `{ action: 'ask_price'\|'where_to_sell'\|'sell'\|'yes'\|'no'\|'set_quantity'\|'set_phone'\|'repeat', payload }` | `TurnResponse` |
| `GET /api/v1/prices?crop=` | last-known prices for offline cache | — | `{ prices[] }` |
| `PUT /api/v1/buyers/me` | create or update the signed-in buyer's profile | `{ name, town, phone, crops[], gstin? }` | `{ buyer }` (status `pending` until approved) |
| `GET /api/v1/listings` | buyer board (any signed-in buyer with a profile) | — | `{ listings[] }` (no phone numbers) |
| `POST /api/v1/listings/[id]/interest` | buyer shows interest (approved buyers only; recorded) | — | `{ phone }` |
| `GET /api/v1/admin/buyers?status=pending` | admin: buyers awaiting approval | — | `{ buyers[] }` |
| `POST /api/v1/admin/buyers/[id]/approve` | admin: approve a buyer | — | `{ buyer }` |
| `GET /api/v1/admin/turns?after=` | admin: recent turns with their traces (polled every second) | — | `{ turns[] }` |
| `GET/POST/PUT /api/inngest` | Inngest's endpoint for background jobs (daily price refresh, listing expiry, trace purge) | signed by Inngest; verified with `INNGEST_SIGNING_KEY` | handled by the Inngest SDK |
| `GET /api/health` | status | — | `{ db, newestPriceDate }` |

```ts
type TurnResponse = {
  turnId: string;
  transcript?: string;
  screen: 'price' | 'quantity' | 'compare' | 'confirm' | 'phone' | 'posted' | 'choose_crop' | 'help';
  card: PriceCard | CompareCard | ConfirmCard | PostedCard | ChooseCropCard;
  speech: { text: string; audioUrl: string | null };
  nextActions: { label: string; action: string }[];   // 2–3 tappable follow-ups
};
```

`speech.audioUrl` is the blob storage address of the cached reply (immutable, CDN-served); there is no audio route in the app.

Errors use one shape: `{ error: { code, messageHi } }` with codes `AUDIO_TOO_LONG`, `RATE_LIMITED`, `STT_UNAVAILABLE`, `BAD_REQUEST`, `SESSION_REQUIRED` (401: no or unknown session cookie; the client starts a new session and repeats the tap) and `SERVICE_UNAVAILABLE` (503: the database could not be reached). The client maps every code to a tap-path screen, never to a dead end.
