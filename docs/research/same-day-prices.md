# Same-day mandi prices for SpeakYield: what exists, what works, what to do

Research date: 2026-11-17. Scope: Samastipur / Muzaffarpur / Begusarai vegetables. Builds on `eval/price-coverage.md` (our 7-day and 60-day Bihar probe) and the "Net price" section of `docs/04-DATA-AND-API.md`. Every claim has a source number [n]. **Unverified** means we could not confirm it.

## Bottom line

No official source will give us same-day vegetable prices for Tajpur, Teghra or Samastipur. Bihar has almost no regulated mandi reporting, and the markets that do report upload late and on only some days. Services that solved "prices three days old" did it by collecting prices themselves: paid market reporters (Reuters Market Light) or farmers' sale receipts (Gramhal). For SpeakYield that means verified reporters at 3–5 nearby mandis, with Agmarknet as the fallback, and every price spoken with its date and source.

## 1. How timely the official data is

- **When markets upload.** Agmarknet's own training material tells each APMC secretary to upload "everyday latest by 5 pm". It names as known problems "Not uploading the data on daily basis – 2-3 days at a time", "Some APMCs are not reporting", and a modal price entered as the average of the minimum and maximum [1]. That fits our probe: 22 Bihar rows at 11:15 IST on 15 Nov, against 82–153 on full days. Agmarknet pays ₹1,000 a month to market staff who upload on more than 20 days a month. This comes from a secondary source [2].
- **Agmarknet 2.0.** The portal was upgraded to Agmarknet 2.0 in November 2025, with a mobile app that lets market officials enter data on the spot. 4,367 mandis are linked [3]. Uttar Pradesh reached "100 percent market reporting" by connecting its Mandi Parishad e-Mandi system to Agmarknet 2.0 through an API [4]. Bihar has no mandi board system to connect in the same way (our inference, see below). We found **no public developer API** for Agmarknet 2.0 or UPAg. UPAg reuses Agmarknet data [5].
- **Lag between data.gov.in and the portal: unverified.** No published figure exists. Both resources are fed from Agmarknet, so the lag is cheap for us to measure ourselves (Plan, item 1).
- **eNAM.** Bihar has **20** eNAM mandis (31 Oct 2024 [6]), still 20 in a March 2026 government release [7]. We could not find the list of names, so we cannot confirm any mandi in Samastipur, Muzaffarpur or Begusarai. Musallahpur (Patna) is being rebuilt and is due to join eNAM [8]. In 2021 Bihar had not even sent eNAM a project report [9].
- **Consumer Affairs Price Monitoring Division.** It collects retail and wholesale prices for **22 commodities from 550 centres** every day through a mobile app [10]. Bihar's sheets list Patna, Bhagalpur, Purnia and Darbhanga, and Darbhanga often shows "NR" (not reported) [11]. Among vegetables it covers only potato, onion and tomato, at city level. It does not cover parwal, bhindi or gobhi at our mandis.
- **mKisan / Kisan Call Centre.** mKisan answers SMS price queries using Agmarknet codes [12]. Its data is the same, so it is no faster.
- **What the 2006 APMC repeal means.** Bihar repealed its APMC Act in 2006. A natural-experiment study found no gain in market efficiency [13]. The planned replacement system "was never implemented". Private, unregulated markets multiplied, and "to our knowledge, Bihar has no government service for checking market prices" [14]. Reporting to Agmarknet is therefore voluntary and patchy. An undated Agmarknet deck lists 58 Bihar markets [1]. We see 4–40 a day.

## 2. How others get same-day prices

| Service | How it gets prices | What it learned |
|---|---|---|
| **Reuters Market Light (RML)** | A paid reporter in each market types closing auction prices **between 11 am and 5 pm** and cross-checks before sending. A chief reporter approves them, then they go out by SMS [15]. RML also had a data-sourcing agreement (MoU) with the Maharashtra and Punjab mandi boards [16]. | 1.3 million users. The company claimed 15–25% higher income [17]. The independent RCT found **no average price effect**, about 6% higher prices for young farmers, and more sales at distant mandis [18][19]. A separate study found RML reduced spatial price dispersion by about 12% [20]. |
| **Gramhal** (chatbot) | Started on government data. Farmers complained of "**prices three days old**", so it switched to **farmers uploading sale receipts** in exchange for tokens. More than 120,000 receipts so far [21]. | It now calls government and mandi data "unreliable with incomplete information" [21]. Its verification method is not published. |
| **Ninjacart** | It buys produce itself. Prices are set from national averages and confirmed to farmers before harvest [22]. | Its "95% accuracy" forecast claim is self-reported [22]. |
| **IFFCO Kisan, Digital Mandi, Gramseva** | Re-publish Agmarknet / data.gov.in [23]. | They have the same lag as our feed. |
| **DeHaat, AgriBazaar, Krishify, Plantix, Gramophone, Kisan Network, Farmer.Chat** | **Unverified.** DeHaat advertises "local mandi rates" [24]. AgriBazaar cites "official government websites" [25]. Farmer.Chat uses "government ministry data and private sector partnership data" [26]. For Krishify, Plantix, Gramophone and Kisan Network we found nothing on how they source prices. | – |

**Bihar evidence (most relevant).** Ziegler et al. (Digital Green / UW, ICTD 2019) interviewed farmers and commission agents in Buxar and ran prototype sessions in Samastipur [14]:
- Farmers already **phone commission agents** to check rates. One agent said "20–25 farmers call me every day".
- Farmers who have a long relationship with an agent say his quotes are accurate. "Unfamiliar commission agents sometimes mislead farmers by quoting prices higher" to pull them to their market. **A reporter's quote needs a second source.**
- Farmers asked to see prices for **only the last 2–4 days**. They "could not predict future prices from past prices".

**What price information is worth.** The evidence is mixed:
- Jensen found phones removed price dispersion and waste in Kerala fish markets [27].
- e-Choupal raised mandi soybean prices by about 1–3% [28].
- Giving potato farmers in West Bengal daily wholesale prices left average farm-gate prices unchanged [29].

The lesson: information helps when the farmer can actually sell elsewhere. A multi-mandi comparison with net-of-transport prices targets exactly that.

## 3. Transport, commission and wastage (published figures only)

- **Transport per quintal per km in north Bihar: no published figure found.** One Buxar farmer reported a trip to the far Ara market at about ₹3,000 for the vehicle plus about ₹1,500 in police bribes. Hired vehicles carry 700–2,500 kg [14]. Keep the interview figure from `04-DATA-AND-API.md` and label it "अनुमानित भाड़ा" (estimated transport).
- **Commission.** Bihar agents charge "a fixed-rate commission per kilogram" (no rate published) [14]. Some withhold ₹1–2 per kg from farmers who owe them credit [14]. In Bhagalpur and Banka, **commission agents made up about 63% of total marketing cost**, followed by transport (about 16%) [30]. We found no published Samastipur or Muzaffarpur commission rate.
- **Spoilage cut at weighing.** For example a trader "might cut 5 kg from a 70 kg bag" (about 7%). Faster-spoiling vegetables get bigger cuts [14].
- **Post-harvest loss, all India.** Vegetables lose 4.87–11.61% (NABCONS 2022). Tomato is at the top of that range [31][32].

## 4. Price outlook

- **Government forecasts are seasonal ranges, not daily numbers.**
  - ICAR-NIAP's network of 14 centres issues pre-sowing and pre-harvest forecasts [33]. Accuracy (100 − MAPE) for vegetables was the **lowest of all crop groups**.
  - Tomato was mostly above 85%, but Kanpur pre-sowing was 66.1%. Potato pre-sowing in Uttar Pradesh was 37.6% in 2014. Onion at Lasalgaon went 89.2% → 38.8% → 87.6% over 2014–16 [33].
  - PJTSAU (Telangana) publishes ranges, for example tomato "Rs 1500–1800" per quintal for Dec 2025–Jan 2026, from 7 years of fortnightly modal prices at one market [34].
  - We found no Bihar market intelligence centre.
- **Model accuracy at large, dense mandis.**
  - Weekly, one step ahead at Azadpur (Delhi): HMM and deep-learning models score roughly 5–13% test MAPE on tomato, onion and potato. The table was hard to read, so check the original [35].
  - Weekly potato, AM-LSTM: MAPE 8.95% [36].
  - Tomato seasonality "is recurrent but not fixed" from year to year [37].
  - We found **no published 1-day / 7-day / 30-day MAPE for gourds, okra or leafy vegetables at small mandis**. Few studies report a naive (persistence) baseline [38].
- **What is honest with 1–5 points a week.** No model, and no forecast number spoken.
  - **Now:** say the last 2–4 reported prices with their dates, as farmers asked [14].
  - **Later:** give a seasonal statement only if code computes it from at least 3 years of that market's or district's history. Example: "in the last 3 years at Samastipur, late-December gobhi was higher than mid-November in 2 of 3 years". Give it only if it beats a seasonal naive baseline in a backtest. If it does not, say nothing.

## 5. Plan for the next 1–3 months (priority order)

| # | Action | Effort | Cost | Risk |
|---|---|---|---|---|
| 1 | **Measure freshness.** Poll the "today" resource every 30–60 min from 10:00 to 20:00 IST and store when each Bihar row first appears. Compare with the Agmarknet 2.0 daily report (check its terms of use before reading it automatically). | 2–3 days | ~₹0 | Low. Tells us whether faster polling is enough. |
| 2 | **Freshness-honest voice output.** Rank mandis by how fresh their price is. Leave prices older than 2 days out of the "best mandi" net-price comparison and say so. Speak the last 2–4 dated prices. | 3–5 days | ₹0 | Low |
| 3 | **Paid reporters at 3–5 mandis** (Samastipur Bazar Samiti, Tajpur, Teghra, Bhagwanpur; Khagaria optional), copying RML. Each report gives the min/modal/max range and the time. It goes in by IVR or WhatsApp voice with a photo of the rate board or parchi. **Two independent sources** before a price is marked verified. Code checks outliers against Agmarknet history. Label it "SpeakYield reporter, Tajpur, 10:40". | 2–4 weeks to recruit and pilot | Our assumption, not researched: a small daily fee per reporter | Medium. Reporter drop-out; agents biased toward their own market [14]. |
| 4 | **Farmer sale receipts** (Gramhal model). After a farmer sells, ask what price they got on a short call, plus a receipt photo. Use these to cross-check reporters. | 2–3 weeks | Small incentive per receipt | Low volume at first; privacy |
| 5 | **Callback when today's price arrives.** If no price yet, offer to call back. | 1 week | Telephony minutes | Low |
| 6 | **eNAM.** Get Bihar's list of 20 mandis from the portal or the state, and add any that are near us. | 1–2 days to check | ₹0 | Likely none nearby |
| 7 | **Transport survey.** Ask the same farmers what they pay per trip. Replace the single interview figure with a median, still labelled as an estimate. | Ongoing | ₹0 | Low |

Defer outlook models until reporters have built 2–3 months of daily data.

**When a mandi has no price today**, say for example: "ताजपुर: आज का भाव अभी नहीं आया। आख़िरी भाव 14 नवंबर का, ₹5000 प्रति क्विंटल, स्रोत Agmarknet। आज का भाव आते ही कॉल करें?" ("Tajpur: today's price has not come in yet. The last price was on 14 November, ₹5000 per quintal, source Agmarknet. Shall we call you as soon as today's price comes?")

Never fill the gap from another mandi or from a model. Prices older than 7 days are spoken only if the farmer asks.

## Sources

1. Agmarknet training deck (DMI), "Problems in Data Reporting"/"Measures for improvement": https://opentextbooks.colvee.org/eextension/assets/pdf/AGMARKNET.pdf
2. VisionIAS, Agmarknet scheme note (16 Oct 2025): https://visionias.in/current-affairs/schemes/ministry-of-agriculture-farmers-welfare/integrated-scheme-for-agricultural-marketing-schemes-agmarknet-portal
3. AgriTimes, Agmarknet 2.0 (20 Dec 2025): https://agritimes.co.in/agmarknet-2-0-e-nam-boost-real-time-mandi-price-transparency
4. The Hans India, UP mandis connected to Agmarknet 2.0: https://www.thehansindia.com/news/national/yogi-government-connects-all-251-up-mandis-to-national-network-1127009
5. india.gov.in, Prices & arrival reports (Agmarknet 2.0 / UPAg): https://www.india.gov.in/category/agriculture-rural-environment/subcategory/agricultural-produce/details/prices-arrival-reports-agmarknet
6. Rajya Sabha PQ 266, 20 Dec 2024: https://rsdebate.nic.in/bitstream/123456789/753230/1/PQ_266_20122024_U2901_p87_p88.pdf
7. PIB document, Apr 2026: https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/apr/doc2026413845801.pdf
8. Patna Press, Musallahpur revamp (Mar 2026): https://patnapress.com/?p=64150
9. Rajya Sabha IQ 254, 30 Jul 2021: https://rsdebate.nic.in/bitstream/123456789/719279/2/IQ_254_30072021_U1321_p184_p184.pdf
10. Dept of Consumer Affairs, Price Monitoring Division: https://consumeraffairs.nic.in/price-monitoring-cell/price-monitoring-cell
11. Bihar PMD daily sheet (Feb 2026): https://betastate.bihar.gov.in/file_2/FileUpload/2026/Feb/02-Feb-2026/33/DyPage/a9a0a2fa-fc27-48b7-b352-ee80afd5e7bf.pdf
12. mKisan pull-SMS codes: https://www.mkisan.gov.in/Home/AboutpullSmsStructCodes
13. Kishore, Kishore, Roy, Saroj (IAAE 2021), Bihar APMC repeal: https://cgspace.cgiar.org/items/8f2a3bd6-b2f9-44d5-ab1a-79a2a2d2ec87/full
14. Ziegler et al., "Fresh Insights … Bihari Vegetable Farmers", ICTD 2019: https://ictd.cs.washington.edu/docs/papers/2019/ziegler_ictd2019.pdf
15. India Together, RML reporter at Kalamna (15 Aug 2010): https://www.indiatogether.org/vidhtech-agriculture
16. Impact assessment of RML in Punjab (FAO AGRIS): https://agris.fao.org/search/ru/records/65de1c2463b8185d9ca7239b
17. GSMA M4D case study, RML (Oct 2014): https://www.gsma.com/mobilefordevelopment/wp-content/uploads/2014/12/M4D-Impact-Case-Study-Reuters-Market-Light.pdf
18. J-PAL, RML evaluation: https://www.povertyactionlab.org/evaluation/improving-price-negotiations-and-profits-through-sms-based-agricultural-information?lang=en
19. Fafchamps & Minten, WBER 2012: https://ideas.repec.org/a/oup/wbecrv/v26y2012i3p383-414.html
20. Parker, Ramdas, Savva, "Is IT Enough?", Management Science 2016: https://pubsonline.informs.org/doi/pdf/10.1287/mnsc.2015.2270
21. TriplePundit, Gramhal (2024): https://triplepundit.com/story/2024/gramhal-chatbot-india-farmers/796196
22. YourStory, Ninjacart (2019): https://yourstory.com/2019/03/startup-ninjacart-tech-enabled-supply-chain-farmers-yrlcfr3a40
23. IFFCO Kisan App Store listing: https://apps.apple.com/us/app/iffco-kisan/id1076226587 ; Gramseva listing: https://krishijagran.com/agriculture-apps/gramseva-kisan/
24. DeHaat, solution for farmers: https://agrevolution.in/solution-for-farmers
25. AgriBazaar App Store listing: https://apps.apple.com/us/app/id1589192238
26. ISDM case study, Digital Green: https://www.isdm.org.in/digital-green
27. Jensen, QJE 2007: https://ideas.repec.org//a/oup/qjecon/v122y2007i3p879-924..html
28. Goyal, AEJ: Applied 2010: https://econpapers.repec.org/RePEc:aea:aejapp:v:2:y:2010:i:3:p:22-45
29. Mitra, Mookherjee, Torero, Visaria (REStat 2018): https://iems.ust.hk/publications/iems-working-papers/asymmetric-information-and-middleman-margins
30. Kumari, Singh, Kumar, J. Pharmacognosy & Phytochemistry 2020, Bhagalpur/Banka: https://www.phytojournal.com/archives/2020/vol9issue4S/PartG/S-9-4-63-583.pdf
31. Lok Sabha AU1872 (NABCONS 2022 losses): https://eparlib.nic.in/bitstream/123456789/2501891/1/AU1872.pdf
32. WRI India on NABCONS tomato loss: https://wri-india.org/node/45201
33. Saxena et al., NIAP Policy Paper 34 (2019), "Market Intelligence in India": https://ncap.res.in/pdf/publication/policy-paper/Market%20Intelligence%20in%20India.pdf
34. PJTSAU tomato pre-harvest forecast (Nov 2025): https://www.pjtau.edu.in/files/AgriMkt/2025/November/Vanakalam-rabi-Tomato-November-2025.pdf
35. Avinash et al., Statistics and Applications 22(2) 2024, TOP at Azadpur: https://ssca.org.in/media/4_SA99102023_R2_SA_26112023_V._Ramasubramanian_FINAL_Finally.pdf
36. Potato LSTM comparison (EAPR): https://eapr.net/node/670
37. Patil et al., arXiv 2604.01792 (2026), Kolar tomato: https://arxiv.org/html/2604.01792v1
38. Chahal & Gopalan, Mobile Mandi (ICTD 2022, LSTM vs persistence): https://www.doc.ic.ac.uk/~axgopala/papers/ictd22-abs.html
