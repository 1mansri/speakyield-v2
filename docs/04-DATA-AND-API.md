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

## Part B tables (D48–D50)

The plan for Part B. Each table arrives in the phase that first needs it (`07` Part B), by an additive migration; column names may be refined in that phase, the rules may not. Phone numbers of every role are stored encrypted with a keyed hash for lookup, as `farmers` already does, because the agent finds callers by number.

**Changed tables**

| Table | Change | Phase |
|---|---|---|
| `farmers` | add `name_spoken?` (text, as the farmer said it), `crop_ids[]`, `created_via` (`call`\|`web`), `verified_via` (`caller_id`\|`agent_call`); `phone_verified` becomes true when either applies; `village_id` required once registered; the consent columns move to `consents` | B3 |
| `buyers` | `name` becomes the business name; in B1 add `phone_hash` (unique) with `phone` encrypted, and `receiving_market_id` (where the crop goes; a row in `markets`, so `market_distances` gives the road distance from each village); in B2 add `available` (bool, default false) and `available_changed_at`. The email for notifications is read from Clerk when B4 needs it | B1, B2 |
| `transport_rates` | becomes the admin-set delivery rate card: one active row, edited in `/admin`, each change a new row so a deal can point to the rate it used | B5 |
| `listings`, `listing_interests` | superseded by `deals`; left unused, then dropped in B4 after checking production holds no rows | B4 |

**New tables**

| Table | Columns (key ones) | Notes | Phase |
|---|---|---|---|
| `delivery_partners` | `id`, `clerk_user_id` (unique), `name`, `phone` (encrypted), `phone_hash` (unique), `vehicle` (enum), `capacity_kg`, `service_village_ids[]`, `status` (`pending`\|`approved`\|`blocked`), `approved_by`, `approved_at` | none seeded | B1 |
| `consents` | `id`, `subject_kind` (`farmer`\|`buyer`\|`partner`), `subject_id`, `notice_version`, `channel` (`web`\|`call`), `call_interaction_id?`, `given_at` | outlives the 30-day transcript purge (D48 c) | B1 |
| `phone_confirmations` | `id`, `phone_hash`, `attempt_id?` (Sarvam's), `status` (`calling`\|`confirmed`\|`failed`\|`expired`), `expires_at`, `created_at` | a website farmer's number is confirmed by an agent call | B1 |
| `offers` | `id`, `buyer_id`, `crop_id`, `price_paise_per_qtl`, `deductions` (jsonb, Zod-validated list of `{ label_hi, kind: 'paise_per_qtl'\|'bps', amount }`), `min_kg`, `max_kg`, `pickup_village_ids[]`, `buyer_collects` (bool: the buyer collects with their own vehicle, so no delivery charge), `valid_until`, `status` (`live`\|`replaced`\|`withdrawn`), `set_via` (`web`\|`call`), `set_call_interaction_id?`, `created_at` | a change inserts a new row and marks the old one `replaced` in one transaction, so history is complete and a deal points to the exact terms; partial unique index: one `live` row per (buyer, crop); an offer past `valid_until` is never read as live | B2 |
| `pending_confirmations` | `token` (pk, random 128-bit), `kind` (`offer_change`\|`deal_confirm`\|`payment_received`\|…), `actor_kind`, `actor_id`, `payload` (jsonb: the computed result to save), `expires_at` (a few minutes), `used_at?` | the read-back token of D49 b; using it twice saves once | B3 |
| `deals` | `id`, `client_request_id` (unique; retries are safe), `farmer_id`, `crop_id`, `quantity_kg`, `village_id`, `fulfilment` (`delivery`\|`buyer_collects`\|`farmer_brings`), `status` (D48 g), `accepted_offer_id?`, `terms` (jsonb: the frozen price, deductions, delivery charge and rate row, net, buyer name), `net_paise?`, `delivery_paise?`, `request_expires_at`, `created_via` (`call`\|`web`), `created_at`, `updated_at` | | B4 |
| `deal_attempts` | `id`, `deal_id`, `offer_id`, `buyer_id`, `rank`, `channel` (`call`\|`notification`), `status` (`pending`\|`calling`\|`accepted`\|`declined`\|`no_answer`\|`expired`), `call_attempt_id?`, `started_at`, `answered_at?` | unique (deal, buyer); one buyer at a time | B4 |
| `delivery_jobs` | `id`, `deal_id` (unique), `pickup_village_id`, `drop_market_id`, `quantity_kg`, `charge_paise`, `partner_id?`, `status` (`open`\|`accepted`\|`picked_up`\|`delivered`\|`cancelled`), `accepted_at?`, `picked_up_at?`, `delivered_at?` | accepting is one conditional update (`… where partner_id is null`): the first acceptance wins | B5 |
| `payout_accounts` | `owner_kind` (`farmer`\|`partner`), `owner_id`, `method` (`upi_id`\|`upi_on_phone`), `upi_id` (encrypted, null for `upi_on_phone`), `updated_at` | unique (owner_kind, owner_id); decided further in B6 (D50 a) | B6 |
| `payments` | `id`, `deal_id`, `kind` (`buyer_to_farmer`\|`farmer_to_partner`), `amount_paise`, `status` (`due`\|`marked_paid`\|`received`\|`disputed`), `utr?`, `marked_paid_at?`, `received_at?` | unique (deal, kind); amounts from `core/pricing`, never typed | B6 |
| `agent_calls` | `id`, `interaction_id` (unique), `direction` (`inbound`\|`outbound`), `role` (`farmer`\|`buyer`\|`partner`\|`unknown`), `actor_id?`, `deal_attempt_id?`, `started_at`, `duration_s`, `transcript` (jsonb), `number_check` (`ok`\|`mismatch`\|`not_checked`), `mismatches` (jsonb) | from the signed post-call webhook; transcript purged after 30 days | B3 |
| `agent_tool_calls` | `id`, `interaction_id`, `tool`, `request` (jsonb, no phone numbers), `reply` (jsonb, including `say`), `ms`, `created_at` | what the transcript check compares against; purged with transcripts | B3 |
| `notifications` | `id`, `actor_kind`, `actor_id`, `kind`, `deal_id?`, `payload`, `created_at`, `read_at?` | the in-app list behind the sound | B4 |
| `push_subscriptions` | `id`, `actor_kind`, `actor_id`, `endpoint` (unique), `keys` (jsonb), `created_at` | web push | B4 |

Indexes: `offers (crop_id, status, valid_until)`, `deal_attempts (deal_id, rank)`, `delivery_jobs (status, pickup_village_id)`, `agent_calls (started_at desc)`, `agent_tool_calls (interaction_id)`.

## Money in hand for an offer (Part B; pure function in `core/pricing`)

```
gross       = offer.price_per_qtl × quantity_qtl
deductions  = Σ per-quintal deductions × quantity_qtl + Σ gross × bps / 10000     (only what the offer lists)
delivery    = 0 if buyer_collects or farmer_brings
              else rate.base + max(0, road_km − rate.free_km) × quantity_qtl × rate.per_qtl_km
              (road_km: farmer's village → buyer's receiving market, from market_distances)
net         = gross − deductions − delivery
rankOffers(offers) → live offers whose pickup area holds the village and whose quantity range fits, by net desc; ties → the offer set most recently
```

The farmer pays the buyer nothing and pays `delivery` to the partner; the buyer pays the farmer `gross − deductions` (D50 b). Mandi prices are still said beside offers as a reference, never mixed into the ranking.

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

## Part B API (D48–D50; added phase by phase, additive only)

**Phone-agent tools** (`/api/v1/agent/…`, `POST`, called only by Sarvam with our bearer token; D49 f). Each is a thin route over a `core` use case, answers within 1.5 s, logs to `agent_tool_calls`, and returns `{ ok, say, data }`: `say` is the Hindi sentence from `core/replies` that the agent reads as given, `data` is for the agent's next step and holds no phone numbers. **Tools take the caller's words, not numbers:** quantity and price changes arrive as the phrase the person said (`"पाँच क्विंटल"`, `"पचास रुपये बढ़ाओ"`) and `core/understanding` parses them, so the model never turns speech into a number we act on. The Sarvam tool name is in brackets.

| Path | Purpose | Phase |
|---|---|---|
| `caller-context` (`caller_context`, on start) | role and context for the caller's number | B3 |
| `price` (`get_price`) | best live offer and freshest mandi price for a crop, for the caller's village | B3 |
| `farmer/register` (`register_farmer`) | village, crops, optional spoken name, spoken consent | B3 |
| `sell/quote` (`quote_sale`) | crop, quantity words and fulfilment → the best offer's money in hand, with a confirm token | B4 |
| `sell/confirm` (`confirm_sale`) | token → creates the deal and starts dispatch (an Inngest event; the tool does not wait) | B4 |
| `offer/propose-change` (`propose_offer_change`) | buyer: crop and change words → read-back with a token; refuses more than ±20% | B3 |
| `offer/confirm-change` (`confirm_offer_change`) | token → saves the new offer row | B3 |
| `availability` (`set_availability`) | buyer: available or not | B3 |
| `deal/respond` (`respond_to_deal`) | buyer on an outbound call: accept or decline, with the deal token; on accept returns the transfer target in an agent variable | B4 |
| `payment/received` (`confirm_payment_received`) | farmer or partner: confirms money arrived, with a token from the read-back | B6 |
| `webhooks/sarvam` | signed post-call event → `agent_calls`, then the transcript number check | B3 |

**Website** (signed-in roles through Clerk; farmers through their confirmed-phone cookie; every write carries a client request id or is an upsert).

| Method and path | Purpose | Phase |
|---|---|---|
| `POST /api/v1/farmers/register` | phone (digits), village, crops, consent → places the agent's confirmation call | B1 |
| `GET /api/v1/farmers/register/[id]` | confirmation status (polled); sets the farmer cookie on `confirmed` | B1 |
| `PUT /api/v1/buyers/me` (extended) · `PUT /api/v1/partners/me` | profiles | B1 |
| `GET /api/v1/admin/partners?status=pending` · `POST /api/v1/admin/partners/[id]/approve` | partner approval | B1 |
| `GET/POST /api/v1/buyers/me/offers` · `POST /api/v1/buyers/me/offers/[id]/withdraw` | the buyer's offers | B2 |
| `PUT /api/v1/buyers/me/availability` | available or not | B2 |
| `POST /api/v1/deals` | the farmer sells from `/app` (same use case as `sell/confirm`) | B4 |
| `GET /api/v1/buyers/me/deals` · `POST /api/v1/deals/[id]/accept` · `POST /api/v1/deals/[id]/decline` | the buyer's side of a deal | B4 |
| `GET /api/v1/notifications` · `POST /api/v1/push/subscriptions` | in-app list and web push | B4 |
| `GET /api/v1/delivery-jobs` · `POST /api/v1/delivery-jobs/[id]/accept` · `…/picked-up` · `…/delivered` | partner pickups | B5 |
| `PUT /api/v1/admin/transport-rate` | the rate card | B5 |
| `PUT /api/v1/farmers/me/payout` · `PUT /api/v1/partners/me/payout` | payout account | B6 |
| `GET /api/v1/deals/[id]/payment` · `POST /api/v1/payments/[id]/paid` · `POST /api/v1/payments/[id]/received` | UPI link and QR, then the two marks | B6 |
| `GET /api/v1/admin/calls?after=` | calls, tool replies and the number check | B3 |
