# 01 · Scope

This is a real, working product, not a staged demo (D27): real prices, real accounts, real offers and deals. Nothing is seeded to look like activity. Scope is derived from walkthroughs the product must do reliably, with real accounts. If a feature is not needed for a walkthrough, it is not in scope.

There are two parts. **Part B (D48–D50) is the current scope**: the end product with four roles and two channels, built in Part B of `07`. **Part A** is the Stage 2 prototype it grew from (the price-by-voice web app, Phases 0–4A); its walkthrough and definition of done are kept below because `/app` must still pass them.

## Part B · The end-product walkthroughs

Before they start, a team member signs up as a buyer and another as a delivery partner on the website, like anyone would, and an admin approves both. The phone agent is Sarvam Voice Agents on a rented number (D49).

**B-1 · A new farmer calls.**

| # | Farmer does | Agent / app does | Proves |
|---|---|---|---|
| 1 | Calls the number from a phone never seen before | Greets, asks nothing, and offers prices: "किस फ़सल का भाव जानना है?" | Hearing a price needs no registration |
| 2 | "आलू का भाव?" | Says the best live buyer offer (buyer, time set, "ख़रीदार का भाव") and the freshest mandi price (market, date, source), each from a tool reply | Rule 3 on the call (D49 a); rule 4 |
| 3 | "पाँच क्विंटल बेचना है, घर से उठवाना है" | Asks the village (by name, in conversation), explains why the number is kept, takes a spoken yes as consent, registers the farmer by the caller's number, then says the money in hand after the buyer's deductions and the delivery charge, and asks "बेचें?" | Registration by voice; net amount before agreeing |
| 4 | "हाँ" | "मैं ख़रीदार से बात करके आपको जोड़ती हूँ" | A deal request |

**B-2 · The buyer gets the request and the two are joined.**

| # | Buyer does | Agent / app does | Proves |
|---|---|---|---|
| 1 | Is marked available | The agent calls the buyer, says crop, quantity, village and the buyer's own offer terms (from a tool reply); the buyer's website also notifies with sound | Availability; outbound call |
| 2 | "हाँ, ले लूँगा" | The agent transfers the call to the farmer; buyer and farmer talk; the deal is confirmed and both get a notification | One call, deal done (D49 e) |
| 2′ | (Unavailable instead) taps Accept on the notification | The agent calls the farmer to confirm | Notification-only path |
| 3 | No answer or "नहीं" | The next buyer in rank order is tried; if all decline, the farmer is told | No dead end |

**B-3 · A buyer changes a price by voice.** The buyer calls: "आलू पचास रुपये बढ़ाओ" → the agent reads back the new price and validity, computed by our code → "हाँ" → the offer changes on the website within 3 s, with the time it was set. A change of more than ±20% at once is refused and the buyer is told to use the website.

**B-4 · Pickup, delivery and payment.** The pickup appears for approved delivery partners in that area → one accepts (a second acceptance is refused) → marks picked up, then delivered → the buyer's screen shows the farmer's UPI payment link and QR with the deal amount → the buyer pays in any UPI app and marks paid → the farmer says "पैसे मिल गए" to the agent (or taps it) → the farmer pays the delivery charge the same way → the deal closes.

**B-5 · The same things by hand.** A farmer registers at `/app` with the digit keypad, taps and voice, and the agent calls to confirm the number. A buyer sets an offer, its deductions and its validity, and switches availability, on `/buyer`. Each walkthrough above also passes with no call at all, by website only.

**B-6 · Something fails.** The Sarvam agent is down or a tool times out: the agent says its fixed failure line and the website keeps working. A transfer fails: the agent calls the farmer back to confirm. `/app` with the Sarvam key removed still degrades to tap-only (Part A, done item 4).

## Part B · In scope

- Phone agent on Sarvam Voice Agents for farmers and buyers: prices and offers, farmer registration, selling, buyer price changes and availability, payment confirmation (D49).
- Website: `/app` (farmer, Hindi; adds registration and selling), `/buyer` (offers, deductions, availability, deals, payment), `/delivery` (pickups), `/admin` (approvals, rate card, calls and transcript checks, disputes).
- Buyer offers with deductions and validity; deals ranked by money in hand; one buyer at a time; call transfer.
- Delivery partners at a fixed admin-set rate (D48 h).
- Direct UPI payments between users, recorded but not processed (D50).
- Notifications: in-app sound, web push, email (D48 i).

## Part B · Out of scope (say so openly)

- Holding money, escrow, a payment gateway, verifying payments (D50 f).
- SMS until DLT registration is approved; WhatsApp (Enterprise-only on Sarvam).
- Our own call service (the exit in D49 i), Maithili/Bajjika recognition, automatic GST lookup, FPO lot pooling, price forecasts.
- 3D graphics anywhere, and any animation library in the farmer app (D9, D15).

## Part B · Definition of done

1. Walkthroughs B-1 to B-6 pass three times in a row with real accounts on real phones (farmer on a basic or low-end phone; buyer and partner on Android Chrome).
2. Every number the agent said in those calls matches a tool reply (the transcript check in `/admin` shows no mismatch).
3. Agent tools answer within 1.5 s at the 90th percentile, measured from our logs.
4. A repeated tool call, webhook or acceptance never creates a second offer change, deal, pickup or payment record.
5. The `security-review` skill has been run on every change that touches uploads, auth, payout details or secrets, and its findings resolved; `06`'s checklist is ticked.
6. Part A's definition of done still holds for `/app`.

## Part A · The Stage 2 walkthrough (kept; `/app` must still pass it)

Called "the demo script" in the other docs. Steps 4–6 (a listing a buyer may notice) are superseded by the deal flow of Part B; steps 1–3, 7 and 8 stand.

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

## Part A · In scope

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

## Part A · Out of scope for Stage 2 (the "technical gaps"; phone calls, direct payments and farmer accounts move into scope in Part B)

- WhatsApp and phone-call channels (architecture keeps them one adapter away).
- Payments or escrow (students cannot hold funds; needs a licensed aggregator).
- Automatic GST lookup of buyers (an admin approves each buyer by hand for now; the verification port exists).
- Confirming a farmer's phone number by OTP or missed call.
- OTP login for farmers, farmer accounts, FPO lot pooling, Maithili/Bajjika recognition, offline queueing beyond cached prices.
- 3D graphics anywhere, and any animation library in the farmer app (see `09-DECISIONS.md`, D9 and D15).

## Part A · Definition of done for the MVP

1. The demo script passes five times in a row on a real low-end Android phone on mobile data.
2. Median time from end of speech to start of spoken answer is under 4 seconds; an acknowledgement sound plays within 300 ms.
3. Every step of the script can also be completed with taps only (mic blocked).
3a. On a phone with cleared data, a first price is heard within 40 seconds of opening the link, before any microphone prompt; a second visit skips the story.
4. With the Sarvam key removed, the app degrades to tap-only with on-screen answers and does not crash.
5. `/app` first load under 300 KB transferred; no layout shift; works at 360 px width; `/admin` and `/buyer` work at 1280 px and above.
6. No API key reaches the browser; rate limits and input limits are active; `06-SECURITY-AND-SCALE.md` checklist is ticked.
7. Phase 4 measurements exist as a file (`eval/RESULTS.md`) and the dossier quotes them.
