# 08 · Stage 2 dossier (9 points) and the 5-minute video

Draft answers in the same plain voice as Stage 1. Slots marked **[M: …]** must be filled from `eval/RESULTS.md` or the build; do not submit with a slot unfilled and do not estimate a measured value.

Hardware-flavoured prompts in the form (fabrication, firmware, battery) do not apply to software; answer with the software equivalent and say "no hardware is fabricated" once.

---

## 1. Explanation of Proposed Solution (required)

SpeakYield lets a farmer ask the market price, compare where to sell and list a crop for sale by speaking Hindi to a phone. There is one button on the screen.

How it works, step by step:
1. Input: the farmer taps and speaks (up to 15 seconds). The phone records, stops by itself when the farmer stops, and sends a small audio file.
2. Speech to text: a Hindi speech-recognition service turns the audio into text. We built this behind an interface, so the service can be changed without touching the rest; we tested two and use the one that did better on our own recordings of Samastipur speakers.
3. Understanding: our own code first looks for crop names, numbers and units using a local word list (including how people here actually say crop names), and a small set of rules decides what the farmer wants: a price, where to sell, or to sell. A language model is used only when the rules cannot decide, and it can only return a fixed form (intent, crop, quantity). **[M: x% of turns were understood by rules alone.]**
4. Decision logic: a small state machine tracks the conversation (ask quantity, read back, confirm). Prices come from our database, which is refreshed daily from the government's mandi price feed. "Where to sell" is calculated, not guessed: money in hand = price × quantity − transport − market fees, for each market within reach, using stored road distances.
5. Output: the reply is built from fixed Hindi sentences filled with database values, so the system cannot make up a price. It is spoken aloud and shown as a card with a crop photo and large digits, always with the market, date and source.
6. Selling: one sentence ("पाँच क्विंटल परवल बेचना है") becomes a draft listing, is read back, and is posted only after a spoken or tapped "हाँ" and a phone number. Buyers see it on their board and call the farmer.

If speech fails once, the app shows crop photos to tap. Every step can be done without speaking.

## 2. Early prototype / working model

- Prototype status: **Working Software / App MVP**
- Live demo / repository URL: `https://speak-yield.vercel.app` (and the GitHub repository link; make it public or add the jury as viewers)
- Demo key highlights (short box): **[M: median 0.0 s from speech to spoken answer · 00% task success on 00 real farmer clips · 00% handled without a language model · works on a ₹7,000 Android phone]**

## 3. Drawings / design sketches

Text: We prepared (1) the system architecture diagram showing the five layers and the swappable speech, language and price services; (2) the conversation state diagram (idle → listening → confirm → posted, with the tap fallback branch); (3) the screen map of the twelve farmer screens and the buyer board; (4) the database diagram. The admin screen of the live product shows the same pipeline running on real turns, step by step with timings.
Link: Drive folder with the drawings PDF.

## 4. Calculations / simulation

Fill from measurements:
- Speech recognition on our own recordings: **[M: 00 clips, 0 speakers from Samastipur; word error rate vendor A 00% vs vendor B 00%; crop-and-quantity correct in 00%]**. After adding local pronunciations to our word list: **[M: 00% → 00%]**.
- Understanding: **[M: 00 of 00 test sentences classified correctly; 00% by rules, 00% needed the model]**.
- Response time on a budget phone over mobile data (**[M: n turns]**): **[M: median 0.0 s, 90% within 0.0 s; breakdown: upload 0.0, speech-to-text 0.0, understanding 0.0, database 0.0, speech output 0.0]**.
- Cost per query, measured: **[M: ₹0.00]** → 20 queries a month = **[M: ₹0.00]** per farmer (Stage 1 estimate: ₹7.05). Caching spoken replies saved **[M: 00%]** of speech-output cost.
- Net-price formula with one real example from the live data: **[M: crop, quantity, village; market A net ₹…, market B net ₹…; difference ₹…]**. Transport rate is from our farmer interviews (₹100–200 per round trip for 12 km) and is marked as an estimate in the app.
- Data coverage: **[M: of our 7 crops × n markets, 00 had a government price in the last 3 days]** (see point 8).

## 5. Bill of Materials and estimated cost (required)

No hardware is fabricated. Itemised cost for the 75-day build and 200-farmer pilot (same as Stage 1, ₹82,499):
1. Speech, language and voice services (pilot usage + development) — ₹10,000
2. Cloud phone number (5-month plan, for the later phone-call channel) — ₹9,999
3. Cloud hosting and database — ₹6,000
4. Field work in Samastipur (two visits, travel, recordings) — ₹30,000
5. Two budget Android test phones (Qty 2 × ₹8,000) — ₹16,000
6. Buyer verification, SMS, domain — ₹3,000
7. Contingency (10%) — ₹7,500

Running cost per farmer: **[M: ₹0.00]** a month measured (estimate was ₹7.05). Spent so far: **[fill: actual spend to date]**.

## 6. Team roles and responsibilities (required)

- Shubham Suman (Team Leader): plan and reviews, pitch presentation, pilot report and documentation.
- Durgesh Kumar (Product and Engineering): application architecture, farmer app, voice turn pipeline, buyer board, deployment.
- Anurag Ranjan (Voice and Language): speech benchmark on our recordings, crop word list, Hindi prompts and spoken replies.
- Sanjay Saini (Market Data and Logistics): daily mandi price pipeline, road distances, transport and net-price model.
- Krupal Thakre (Field Trials and Partnerships): farmer interviews and recordings, field testing on real phones, FPO and buyer outreach.
Testing is shared: each feature ships only after five farmers complete it without help.

(Check that this matches what each person actually did; a juror may ask any member.)

## 7. 75-day milestone progress chart (required)

Write it against the Stage 1 plan. Replace statuses with the truth on the day you submit:
- Day 1–15: Field interviews and first voice recordings in Samastipur — **[Completed / In progress: n clips of 150 target]**
- Day 1–20: Live mandi price pipeline — **[status]**
- Day 10–30: Speech benchmark on our recordings; crop word list — **[status]**
- Day 16–40: Voice-first screen: ask a price, hear where to sell — **[status]**
- Day 25–45: Money-in-hand comparison with transport — **[status]**
- Day 41–60: Voice listing and buyer matching — **[status: working with real buyer accounts approved by the team; on-boarding of more buyers scheduled]**
- Day 46–62: Field trial with 50 farmers, 10 buyers, 2 FPOs — Scheduled
- Day 61–75: Pilot with 200 farmers, measurement, final demo — Scheduled

Being ahead on software while honest that field trials are still ahead reads better than claiming everything is done.

## 8. Identified technical gaps (required)

1. Speech recognition on local accents. On our recordings the error rate is **[M: 00%]**; crop names and quantities are where it fails. Maithili and Bajjika speakers are not yet tested in numbers.
2. Price data coverage and freshness. The government feed does not report every Bihar market every day, and village haats are not in it at all (**[M: coverage figure]**). We show the price date and need FPO-reported prices to fill gaps.
3. Local units. Farmers use man, katta and bora; weights vary by village and are not yet field-confirmed, so the app asks for kilos.
4. Transport cost model rests on few data points; needs measurement across vehicles and distances.
5. Buyers are approved by hand by the team; automatic GST lookup is pending. Farmers' phone numbers are not yet confirmed by OTP.
6. Works in a browser only; WhatsApp voice notes and phone calls (for farmers without smartphones) are designed for but not built.
7. Poor networks: prices are cached on the phone, but posting a listing offline is not yet queued.

## 9. Risks and mitigation strategies (required)

| Risk | Mitigation |
|---|---|
| The app mishears a crop or quantity and a farmer acts on it | Read-back and explicit "हाँ" before any listing; local word list corrected from real errors; tap fallback after one miss |
| A stale or wrong price is trusted | Date and source in every answer; prices older than 3 days are announced as old; the language model is never allowed to state a price |
| A speech or AI service fails, changes price or terms | Each service sits behind an interface; a second speech service is already integrated; open self-hosted models (AI4Bharat) are the planned fallback |
| Farmers do not adopt voice | First-use spoken tutorial; a helper-call button; field testing rule of five unaided farmers per feature; WhatsApp channel next, since they already use it |
| Fraudulent buyers | Only verified buyers see phone numbers; every reveal is logged; GST verification before the pilot |
| Privacy | No voice stored; phone number collected only with spoken consent for listings and stored encrypted; designed to the DPDP Act |
| Abuse of the public demo link | Rate limits, audio size limits, daily budget cap that falls back to tap-only |
| Payments compliance | We do not hold money; payments only later through a licensed payment aggregator |
| Team time (exams) | Scope fixed to three flows; phase plan with acceptance checks; each work package has one owner |

---

## The 5-minute video (max 5:00 — aim for 4:45)

| Time | Picture | Voice-over (plain, first person) |
|---|---|---|
| 0:00–0:20 | Screen recording of the landing page road, km 0 to km 12 (price slate reads "₹ ??" until the mandi), ending on Jay Kishor Singh and his words: “उचित दाम नहीं मिल पाता है।” | "This is Jay Kishor Singh from Malti, Samastipur. He sold 50 quintals of parwal this season. He told us one thing: we don't get a fair price." |
| 0:20–0:50 | Deck slide 4 (89.8%, one buyer), then the three farmer cards | The problem in three sentences: price known only at the mandi, better price heard too late, apps need reading. |
| 0:50–1:05 | Title: SpeakYield — बोलकर बेचें | "So we built a way to sell by speaking." |
| 1:05–2:50 | **Real phone, real hands** (ideally a farmer or family member in Samastipur; otherwise a team member), screen and voice audible: ask price → where to sell → sell → "हाँ" → buyer's phone shows the listing | Minimal narration; let the app speak. Caption each stage: Ask · Compare · Sell. Show the mumble → photo fallback for five seconds. |
| 2:50–3:35 | `/admin` trace: the same turn with the pipeline and milliseconds; show the two speech vendors' measured results | "Here is what happens in those few seconds." Name the five steps; state the measured numbers. "The AI never makes up a price; every number comes from the government feed in our database." |
| 3:35–4:05 | Results table from `eval/RESULTS.md`; cost per farmer | Accuracy on our own Samastipur recordings, response time, cost per month. |
| 4:05–4:30 | 75-day chart with done / in progress / next; gaps listed honestly | "What works today, and what does not yet." |
| 4:30–4:50 | Team on camera, one line each or leader only; institute | Who does what; "next: 50 farmers in Samastipur." |
| 4:50–5:00 | Link and QR to the live app | "Try it yourself: speak-yield.vercel.app." |

Recording notes: phone demo in one continuous take (no cuts inside a flow — cuts look like faking); record the phone screen with internal audio plus a camera on the hands; quiet room but leave some real background; subtitles in English for the Hindi speech; export 1080p; upload unlisted to YouTube and test the link in a private window.
