# The Sarvam phone agent (D49)

The phone channel for the trial: Sarvam Voice Agents answers a rented number, talks in Hindi with its own speech and model, and calls our tools under `/api/v1/agent/…` for every fact. This folder is the source of truth for what is pasted into Sarvam's dashboard:

| File | What it is |
|---|---|
| `prompt.md` | The agent's Hindi instructions (version string at the top) |
| `tools.json` | Every tool: URL, body, variables saved from the reply, the "If it fails" line |
| `README.md` | What Sarvam's docs say (read 21 Nov 2026), how to set it up, and what is still to be checked on a live call |

## What Sarvam's docs say (read 21 Nov 2026)

Read from `docs.sarvam.ai/voice-agents` as raw Markdown, every page listed at the end. Facts our code depends on:

**API tools** (`/build/tools/https-tool`)
- Fields: name (snake_case), description, method, URL, path, params, headers, body, auth.
- Auth types: none, bearer token, api_key or basic. The credential is stored in **Settings → Secrets**.
- **Max wait:** up to 30 s. **If it fails:** the line the agent says on a timeout or an error.
- **Save reply into variables:** maps reply fields to agent variables.
- **Response template:** what the model sees, e.g. `{{balance}}`. Ours is `{{say}}`.
- When a tool runs: `run` (during the conversation), `on_start` or `on_end`.
- Call-context variables, inserted with `@`:
  - **User Identifier:** the other party's number, on inbound and outbound calls alike (the builder's Send sends none).
  - **Interaction ID:** suggested as an idempotency key.
  - Also Call Transcript and Call Length.
- Egress addresses for firewalls: `4.213.167.70` and `35.154.84.150` (in `config.agent.egressIps`; a tool call from elsewhere is logged).

**Hooks** (`/build/on-start-on-end-hooks`)
- An `on_start` tool runs before the agent speaks, with no model involved. Its reply fields are mapped into agent variables. This is our `caller_context`.

**Webhooks** (`/settings/webhooks`, `/api/deployments/webhooks/webhook-payload`)
- Only a **stored** webhook config (Settings → Webhooks, which gives a `webhook_id`) is signed.
- Signature: header `Sarvam-Signature: sha256=<hex>`, which is the HMAC-SHA256 of `"<Sarvam-Timestamp>.<raw body>"` keyed by the whole `whsec_…` secret. The docs advise refusing timestamps older than 5 minutes.
- Inbound payload fields: `interaction_id`, `user_phone_number` (E.164), `start_datetime`, `duration` (seconds), and `interaction_transcript` as a list of `{role, en_text, indic_text?}`.
- Retry policy: not documented. A webhook can be re-sent by hand from the API.

**Instant outbound** (`/api/instant-outbound/create`, `/api/instant-outbound/webhook-payload`)
- Request: `POST https://apps.sarvam.ai/api/outbounds/v1/orgs/{org}/workspaces/{ws}/outbounds`, with header `X-API-Key` (a Voice Agents key, from Settings → API Key; the speech API uses a different header).
- Body: `app_config` (app id and version, `connection_config`, `agent_variables`, `app_overrides`), `user_config.user_phone_number` and `webhook_config {url, metadata}`. Response: `{attempt_id}`.
- The result webhook carries `attempt_id`, `status` (connected, no_answer, busy or failed) and our metadata. **It is not signed**, so ours carries an HMAC of the confirmation id in `metadata.key`, which the route checks.
- Limits on pay-as-you-go: 4 calls at once, 20 started per minute.

**Call transfer** (`/build/tools/call-transfer`)
- A core tool. The target is a fixed number or an agent variable.
- Works end to end on Vobiz (including numbers rented from Sarvam) and Plivo.
- Used from B4.

**Numbers and deployments** (`/deploy/telephony/rent-from-sarvam`, `/deploy/inbounds`)
- Renting a number needs KYC. It costs ₹59 per 30 days, auto-renewed from wallet credit; with too little credit the number is released.
- An inbound deployment links the agent version and the number, with answering hours. **The default is 09:00–18:00; set it to all day, every day.**

**Model and voice** (`/build/models`, `/build/voice-language`)
- There is no model choice and you can't bring your own model. Only the temperature can be set (0.1–0.9).
- Speech is Bulbul V3 or V4; V3 is retired on Voice Agents on 25 Nov 2026, so use V4.
- Turn on "Output numbers in Indic" so numbers are spoken as Hindi words.

**Price** (`/pricing`): ₹3.50 a minute on pay-as-you-go, plus ₹0.20 per 30 s of Sarvam telephony. Unanswered calls are free.

## Set it up (you, in the dashboard)

1. **Account and number.** Either:
   - **Rent from Sarvam:** Voice Agents → Deploy → Phone Numbers → Add Connection → Rent from Sarvam. Complete KYC and buy one number.
   - **Your own Plivo account** (chosen 22 Nov 2026; docs: `/deploy/telephony/plivo`, read 22 Nov 2026):
     1. In Plivo, buy an Indian number (Plivo does its own KYC for India).
     2. In Plivo, create an Application with Answer URL `https://apps.sarvam.ai/api/app-runtime/v1/channels/plivo` and assign the number to it. This is needed for incoming calls only.
     3. In Sarvam: Deploy → Phone Numbers → Add Connection → Plivo. Enter the Plivo Auth ID and Auth Token there; they are kept by Sarvam, never by our app, so they are not in `.env.example` or Vercel.
     4. Import the number into that connection.
     - Outgoing calls use the same connection, and call transfer (B4) works on Plivo with no extra setup.

   Either way, note the **connection id** and the number.
2. **Secrets.**
   - Make the tool token: `openssl rand -base64 32`. Put it in `.env.local` and Vercel as `SARVAM_AGENT_TOOL_TOKEN`, and in Sarvam under Settings → Secrets as `SPEAKYIELD_TOOL_TOKEN`.
   - Create a Voice Agents API key (Settings → API Key) and put it in `.env.local` and Vercel as `SARVAM_AGENT_API_KEY`.
   - Never paste either into chat.
3. **Agent.** Create an empty agent named SpeakYield:
   - Starting language Hindi.
   - Bulbul V4 with a Hindi male voice (chosen 22 Nov 2026; the instructions and greetings speak as a man, while the website keeps its female voice).
   - "Output numbers in Indic" on.
   - Temperature 0.1.
   - Paste `prompt.md`'s Instructions section.
4. **Variables.** Add the input variables `greeting`, `role`, `registered`, `village_name`, `crops`, `caller_name`, `buyer_name`, `available`, `offer_token`, `confirmation_id` and `purpose` (all String). Of these, only `greeting`, `role`, `registered`, `village_name`, `crops`, `caller_name`, `buyer_name` and `purpose` are sent to the model; `offer_token` and `confirmation_id` are not.
5. **Tools.** Add each tool from `tools.json` exactly as written:
   - URL and method POST.
   - Auth: bearer token, `SPEAKYIELD_TOOL_TOKEN`.
   - Body, with the `@` values inserted as chips.
   - Response template: the `@say` chip in "Send fields from the API response to the agent" (press Send once first so the field list appears).
   - Fields the agent fills: ⚙ → Let the agent decide, with the Hindi description from `parameters`.
   - Save reply into variables, where `tools.json` lists them.
   - Max wait 5 s.
   - If it fails: the line given.
   - `caller_context` runs "When the call starts", with Include in context off.
   - Give `greeting`, `role` and `registered` the defaults `नमस्ते, मैं स्पीकयील्ड से बोल रहा हूँ. किस फ़सल का भाव जानना है?`, `farmer` and `false`, and remove the template's own `user_name` variable.
6. **Webhook.** Settings → Webhooks → create one for `https://www.speakyield.tech/api/v1/agent/webhooks/sarvam`. Copy the `whsec_…` secret, which is shown once, into `.env.local` and Vercel as `SARVAM_WEBHOOK_SECRET`.
7. **Deploy.** Commit an agent version. Deploy → Inbounds → Create Inbound with that version and the number, answering hours 00:00–23:59, every day, time zone Asia/Kolkata, and the webhook from step 6.
8. **Tell me the ids** (not secrets): organisation, workspace, agent (app) id and committed version, connection id and the agent's number. They go in `config.agent.ids`, which is what lets the website place the confirmation call.
9. **Apply the migrations** to production when you merge (`pnpm db:migrate` against production's `DATABASE_URL`), as with 0004 and 0005.

## Still to be checked on a live call

The docs leave these open. Each is checked on the first test calls and the answer written here:

- [x] **How the model fills a tool's body fields** (22 Nov 2026, builder test). Each body field has a value dropdown and a ⚙: ⚙ → **Let the agent decide** makes the model fill it, with a description box and a Required switch (Type Text); **Agent variable** picks Interaction ID, User identifier or one of our variables. The agent sent the caller's words as said (`"crop_words": "फूलगोभी"`, `"village_words": "मालती"`), and once typed in Latin (`"malti"`), which is why villages and crops also match by slug and English name.
- [x] **The format of User Identifier in a tool body** (23 Nov 2026, live calls on the Plivo number). Inbound: 13 digits, `022` and the 10-digit mobile (a trunk code added by the exchange); outbound: 11 digits, `0` and the mobile. `parseCallerNumber` reads both, and also `+91…`, `91…`, `0091…` and any `0XX` trunk code; the website's keypad parser stays strict. `/admin/calls` logs only the shape (`digits(13) prefix 022`, `caller_read`), never the number.
- [x] **Whether a reply's `data` fields can be saved into variables by path** (22 Nov 2026): yes, the builder accepts `data.role` and lists `data.*` fields after a Send. The response box ("Send fields from the API response to the agent") takes `@say` as a chip once a Send has shown the reply's fields.
- [x] **What the builder's Send sends for call context** (22 Nov 2026): an empty Interaction ID and no caller. The tools accept both (a fresh interaction id is made, so nothing on it counts as consent).
- [ ] **Whether `indic_text` is present in the webhook transcript.** Without it the number check marks the call `not_checked` (`en_text` is a translation). The fallback is Sarvam's transcript API.
- [ ] **Whether the on-start hook also runs on outbound calls**, and what `greeting` then holds. The prompt overrides it for `confirm_phone`.
- [ ] **Which number the farmer sees on a transferred call** (B4, D49 e).

## Pages read (21 Nov 2026)

`/voice-agents` and its `llms.txt`.

Build:
- `/build/tools`, `/build/tools/core-tools`, `/build/tools/https-tool`, `/build/tools/call-transfer`, `/build/tools/data-validation`, `/build/tools/mocking-a-tool`, `/build/tools/code-tools`
- `/build/on-start-on-end-hooks`, `/build/variables-personalization`, `/build/concepts/harness`, `/build/system-prompt`, `/build/navigating-workspace`, `/build/voice-language`, `/build/models`, `/build/conversation-settings`

Deploy:
- `/deploy/telephony`, `/deploy/telephony/rent-from-sarvam`, `/deploy/telephony/exotel`, `/deploy/inbounds`, `/deploy/deploy-with-code`

API:
- `/api/introduction`, `/api/instant-outbound/create`, `/api/instant-outbound/webhook-payload`
- `/api/deployments/create`, `/api/deployments/webhooks/webhook-payload`, `/api/deployments/webhooks/list`, `/api/deployments/webhooks/retry`, `/api/campaigns/webhooks/webhook-payload`
- `/api/webhook-configs/overview`, `/api/webhook-configs/create`
- `/api/analytics/overview`, `/api/analytics/attempts`, `/api/analytics/interactions`, `/api/analytics/transcripts`

Settings and other:
- `/settings/webhooks`, `/settings/secrets`, `/settings/api-key`, `/pricing`, `/monitor/agent-analytics/tools`, `/mcp`
- `docs.sarvam.ai/changelog/2026/8/20`, `docs.sarvam.ai/api-reference/authentication`
