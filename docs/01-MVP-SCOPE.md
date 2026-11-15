# 01 · MVP scope

This is a real, working product, not a staged demo (D27): real prices, real buyer accounts, real listings. Nothing is seeded to look like activity. Scope is still derived from one thing: the walkthrough below, which the team performs with real accounts in the 5-minute video and at the presentation. If a feature is not needed for that walkthrough, it is not in the MVP.

## The walkthrough (called "the demo script" in the other docs; the product must do exactly this, reliably)

Before it starts, a team member signs up as a buyer at `/buyer` like any buyer would, and an admin approves them.

Setting: a budget Android phone, Chrome, mobile data. Farmer persona: a vegetable grower in Malti, Samastipur (matches the interviews).

| # | Farmer does | App does | Proves |
|---|---|---|---|
| 1 | Opens the link (it carries the village), taps "शुरू करें", then taps a crop photo | Unlocks audio; on a first visit plays the 20-second spoken animated story; shows the home screen (one mic, four crop photos); the photo tap speaks that crop's price. No microphone prompt yet | No login, no typing, no reading; a first price by one tap (`03` "First visit") |
| 2 | Taps mic, says "आज परवल का भाव क्या है?" | On the first mic tap, the microphone explainer and then the browser's prompt. Ring pulses with the voice, auto-stops on silence, says "सुन लिया", then speaks and shows: price per kg, market, date, source | Ask (slide 6, stage 1) |
| 3 | Taps "कहाँ बेचूँ?" (or says it) and gives quantity "पाँच क्विंटल" | Speaks the best option first: money in hand at 2–3 markets after transport and fees; card shows the ranked options | Compare (stage 2); the "money in hand" idea |
| 4 | Says "पाँच क्विंटल परवल बेचना है" | Reads the listing back: "पाँच क्विंटल परवल, मालती गाँव से. ठीक है?" | One sentence becomes a listing |
| 5 | Says "हाँ" (or taps ✅), then ticks the agreement box | Explains why the number is needed and that it does no harm; after the tick, asks for the phone number on a big numeric keypad, reads it back, posts | Read-back and explicit, recorded consent |
| 6 | — | The signed-in buyer's board (second device) shows the new listing within 3 seconds; the buyer taps "interested", sees the farmer's number and calls. The farmer's screen says how many approved buyers can see the listing, and names the buyer once one is interested | Sell (stage 3), end to end, with real accounts |
| 7 | Mumbles something unclear | After one failed attempt, shows crop photos to tap instead of looping | Error path designed first |
| 8 | (Desktop) an admin opens `/admin` | The live trace of the turn just made: audio → transcript → intent → price lookup → net calculation → reply, with milliseconds for each step | Engineering depth, measured latency; also the team's real operations screen |

## In scope

- Landing page at `/` for the jury, buyers and FPOs: the approved बारह किलोमीटर design (`10-LANDING-PAGE.md`). The farmer app lives at `/app`.
- Farmer web app (Hindi only): welcome, home, listening, answer card, compare card, sell flow, error/tap fallback, help.
- Buyers `/buyer`: real sign-up with Clerk, a short profile (name, town, phone, crops bought, optional GSTIN), then the live board of listings. Farmers' numbers are shown only to buyers an admin has approved, on "interested".
- Farmers: no account and no password. A farmer becomes a real user the first time they post, identified by the phone number they give (not yet confirmed by OTP).
- Admin `/admin` (admin role): approve buyers; watch the live trace of turns.
- Seven crops: परवल, भिंडी, फूलगोभी, खीरा, मिर्च, आलू, मक्का (the interview crops plus the deck's maize and potato).
- One origin village (Malti) by default, selectable among 3–4 villages; 4–6 markets with real road distances (reference data, loaded once).
- Real daily prices from data.gov.in where the market reports; otherwise the last reported price with its true date, or a field-reported price entered by the team and labelled as such. If there is no real price, the app says so ("भाव अभी उपलब्ध नहीं"); it never shows a sample price.
- Per-turn trace and timing stored for measurement.
- Evaluation scripts: recognition accuracy on our clips, intent accuracy on a written utterance set, end-to-end latency.

## Out of scope for Stage 2 (say so openly; these are the "technical gaps")

- WhatsApp and phone-call channels (architecture keeps them one adapter away).
- Payments or escrow (students cannot hold funds; needs a licensed aggregator).
- Automatic GST lookup of buyers (an admin approves each buyer by hand for now; the verification port exists).
- Confirming a farmer's phone number by OTP or missed call.
- OTP login for farmers, farmer accounts, FPO lot pooling, Maithili/Bajjika recognition, offline queueing beyond cached prices.
- 3D graphics anywhere, and any animation library in the farmer app (see `09-DECISIONS.md`, D9 and D15).

## Definition of done for the MVP

1. The demo script passes five times in a row on a real low-end Android phone on mobile data.
2. Median time from end of speech to start of spoken answer is under 4 seconds; an acknowledgement sound plays within 300 ms.
3. Every step of the script can also be completed with taps only (mic blocked).
3a. On a phone with cleared data, a first price is heard within 40 seconds of opening the link, before any microphone prompt; a second visit skips the story.
4. With the Sarvam key removed, the app degrades to tap-only with on-screen answers and does not crash.
5. `/app` first load under 300 KB transferred; no layout shift; works at 360 px width; `/admin` and `/buyer` work at 1280 px and above.
6. No API key reaches the browser; rate limits and input limits are active; `06-SECURITY-AND-SCALE.md` checklist is ticked.
7. Phase 4 measurements exist as a file (`eval/RESULTS.md`) and the dossier quotes them.
