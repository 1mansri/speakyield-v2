/**
 * Every word and figure on the landing page (docs/10 "Page structure", D41, D42), in one place so
 * the page, /faq and the structured data can never disagree (docs/12 §3.5).
 *
 * Rules kept here:
 * - The phone call is the vision and is written in the future ("will", "we are building"). Nothing
 *   that is not built is described in the present tense, and there is no phone number (D42).
 * - Every figure has its source and date beside it: a cited study from RESEARCH.md or the team's own
 *   interviews (RESEARCH.md §10). Live prices come from the database with market, date and source.
 * - No individual names for the team, no institution, no user counts, partners or awards.
 */

export const SITE = {
  name: "SpeakYield",
  nameHi: "बोलकर बेचें",
  /** The one fixed description (docs/12 §3.5). */
  description:
    "SpeakYield is a Hindi voice agent for smallholder farmers in Bihar. It works today as a web app with real mandi prices; a phone line that farmers can call is being built.",
  team: "Team SpeakYield",
  place: "Samastipur, Bihar",
  email: "kumardurgesh.web@gmail.com",
} as const;

export const MAILTO = {
  contact: `mailto:${SITE.email}`,
  buyer: `mailto:${SITE.email}?subject=${encodeURIComponent("Buyer interest")}`,
} as const;

export const HERO = {
  title: "A voice agent that farmers will reach with an ordinary phone call.",
  lede: "They will talk to it in Hindi, with nothing to read, type or install, and it will find the buyer who leaves them the most money. We are building it for smallholder farmers in Samastipur, Bihar.",
  status: "Live today as a web app: real mandi prices, asked by voice in Hindi. The phone line is being built.",
} as const;

export type Status = "Live" | "In progress" | "Planned";

/** A figure with the source it comes from. `href` is the primary document. */
export interface Figure {
  value: string;
  text: string;
  source: string;
  /** The primary document; left out where no working address has been confirmed. */
  href?: string;
}

export const PROBLEM = {
  title: "The problem, in numbers",
  lead: "In Bihar most crops are sold to a trader inside the village, by farmers with very little land, who learn the price last.",
  figures: [
    {
      value: "90%+",
      text: "of crops such as paddy, wheat and maize in Bihar are sold within the village to traders and commission agents. Bihar abolished its regulated mandi system in 2006.",
      source: "NCAER Policy Brief No. 3, November 2019",
      href: "https://ncaer.org/wp-content/uploads/2022/01/Policy-Brief-Vol-3-November-2019.pdf",
    },
    {
      value: "95.0%",
      text: "of Bihar households that sold maize sold it mainly to the local market or trader. None sold to a government agency.",
      source: "NSS 77th round, Report 587 (MoSPI), January to June 2019",
      href: "https://mospi.gov.in/sites/default/files/publication_reports/Report_587m_0.pdf",
    },
    {
      value: "91.2%",
      text: "of Bihar's 16.41 million farm holdings are smaller than one hectare.",
      source: "Agriculture Census 2015-16",
      href: "https://agcensus.da.gov.in/document/agcen1516/T1_ac_2015_16.pdf",
    },
    {
      value: "33%",
      text: "of what a consumer pays for tomatoes reaches the farmer. For onions it is 36%, for potatoes 37%.",
      source: "RBI Working Paper 08/2024",
      href: "https://rbi.org.in/Scripts/PublicationsView.aspx?id=22723",
    },
  ] satisfies Figure[],
} as const;

/** The road (docs/10 "The story, stop by stop"); the interview facts are RESEARCH.md §10. */
export const ROAD = {
  label: "The 12 km road from Malti village to the mandi in Samastipur",
  slate: {
    labelHi: "आज का भाव · परवल",
    label: "Today's rate, per kg",
    meterHi: "आना-जाना किराया",
    meter: "₹100–200",
    notes: {
      unknown: "Not known until he reaches the mandi.",
      known: "Learned at the gate, at km 12.",
      late: "Sold. A better price was somewhere else.",
      voice: "Asked aloud, answered at km 0.",
    },
  },
  next: ["Walk the next 3 km", "Walk the next 3 km", "Walk the next 3 km", "Walk the last 3 km", "Sell and turn home", "Fold the road", "Now read the numbers"],
  miles: [
    { label: "0", aria: "km 0, Malti" },
    { label: "3", aria: "km 3" },
    { label: "6", aria: "km 6" },
    { label: "9", aria: "km 9" },
    { label: "12", aria: "km 12, the mandi" },
    { label: "बाद", aria: "After the sale", hi: true },
    { label: "घर", aria: "Back at km 0, with SpeakYield", hi: true },
  ],
} as const;

export const CALL = {
  title: "What we are building: one phone call",
  lead: "None of this is live yet. This is the call the team is building toward, step by step.",
  steps: [
    { title: "Any phone", text: "The farmer will call an ordinary number, from a basic phone or a smartphone." },
    { title: "Greeted by name", text: "The agent will know the number and greet the farmer by name, in Hindi." },
    { title: "Live mandi prices", text: "It will check today's mandi prices for the crop the farmer wants to sell." },
    { title: "The best verified buyer", text: "It will work out which verified buyer leaves the farmer the most money after transport and fees." },
    { title: "A call to the buyer", text: "It will call that buyer and say which crop is for sale, how much, and from which village." },
    { title: "One call, one order", text: "It will join the farmer and the buyer on one call and place the order." },
  ],
  needs: "Before the call can work, farmers need to register once with their phone number, buyers need to be verified, and the phone line needs a conference bridge. Each comes after the web app.",
} as const;

export const TODAY = {
  title: "What works today",
  lead: "The same core runs today as a web app in Hindi. Open it on a phone, tap a crop or ask aloud, and hear today's mandi price.",
  items: [
    {
      name: "Ask",
      nameHi: "पूछिए",
      status: "Live" as Status,
      text: "Ask today's price by voice in Hindi, or tap a crop photo. Every answer carries its market, its date and its source.",
    },
    {
      name: "Compare",
      nameHi: "तुलना",
      status: "In progress" as Status,
      text: "Next, the money a farmer keeps at each nearby market after transport and fees, best first.",
      formula: "Money in hand = price × quantity − transport − fees",
    },
    {
      name: "Sell",
      nameHi: "बेचिए",
      status: "In progress" as Status,
      text: "Then, listing a crop with one spoken sentence. The app will read it back, the farmer will say हाँ, and verified buyers will call.",
    },
  ],
  screenLabel: "The farmer app's home screen, as it runs at /app: the crop photos to tap and the बोलिए button.",
} as const;

export const LIVE = {
  title: "A real price, live from the app",
  sourceEn: {
    agmarknet: "Agmarknet daily mandi prices, through data.gov.in",
    field_report: "a price reported from the field by the team",
  },
  cropEn: "cauliflower",
  unitEn: { kg: "a kg", quintal: "a quintal" },
  villageEn: "Malti",
} as const;

export const WHY_CALL = {
  title: "Why a phone call",
  lead: "For many farmers in Bihar a phone call is the only interface that works. There is nothing to read, nothing to type and no app to install, and a basic phone is enough.",
  figures: [
    {
      value: "51.4%",
      text: "of women in Bihar have a mobile phone they use themselves. Only 20.6% have ever used the internet.",
      source: "NFHS-5 State Fact Sheet, Bihar, 2019-20, women aged 15 to 49",
    },
    {
      value: "61.9%",
      text: "of people in Samastipur district can read and write. Among women it is 51.5%.",
      // samastipur.nic.in did not answer from here (16 Nov 2026), so the source is named, not linked.
      source: "Census of India 2011, District Census Handbook, Samastipur",
    },
    {
      value: "21%",
      text: "of rural Indians who do not use the internet say it is too difficult for them to understand and use.",
      source: "IAMAI and Kantar, Internet in India 2024",
      href: "https://www.iamai.in/sites/default/files/research/Kantar_%20IAMAI%20report_2024_.pdf",
    },
  ] satisfies Figure[],
  holdsTitle: "What already holds today",
  holds: [
    "Voice in Hindi, with crop photos to tap whenever speech is not understood.",
    "No sign in for farmers: no name and no password.",
    "Every price carries its market, its date and its source.",
    "No made up prices. The language model never writes a number; when there is no real price, the app says so.",
  ],
} as const;

export const BUYERS = {
  title: "For buyers and FPOs",
  lead: "When selling goes live, verified buyers and farmer producer organisations will see crops that farmers listed by voice, and call the farmer directly.",
  points: [
    { title: "What you will get", text: "The crop, the quantity and the village, from a farmer who heard the listing read back and confirmed it aloud." },
    { title: "How approval will work", text: "You sign up with your name, town, phone and the crops you buy. The team checks and approves you before any farmer's number is shown." },
    { title: "Until then", text: "Buyer sign up is not open yet. Write to us and we will contact you when it opens." },
  ],
} as const;

export const ROADMAP = {
  title: "Where we are and what comes next",
  steps: [
    {
      status: "Live" as Status,
      label: "Built",
      title: "The web app",
      text: "Real mandi prices from Agmarknet for seven crops, asked by voice in Hindi or by tapping a crop photo, for villages around Samastipur.",
    },
    {
      status: "In progress" as Status,
      label: "In progress",
      title: "Compare and sell",
      text: "The money in hand at each market after transport and fees, and selling by one spoken sentence to verified buyers.",
    },
    {
      status: "Planned" as Status,
      label: "Planned",
      title: "The phone call agent",
      text: "A call from any phone, a greeting by name, and the best verified buyer joined on one conference call.",
    },
  ],
  join: "The web app is the first channel. The phone call is the next one, on the same core.",
} as const;

export const TEAM = {
  title: "Who is building it",
  text: "Team SpeakYield, in Samastipur, Bihar. We started by talking to farmers who sell their vegetables at the Bazar Samiti in Samastipur.",
} as const;

export const PRIVACY =
  "Privacy: farmers do not sign in and are not asked for a name. What a farmer says is sent to a speech service to be turned into text; the recording is not kept. The text and timings of each question are kept so the team can check the answers.";

/**
 * /faq (docs/12 §3.2): real questions, answered in two or three sentences each, in English and in
 * Hindi, using only facts from the code, the decisions in docs/09 and RESEARCH.md. The Hindi needs
 * a read-through by a Samastipur speaker before it is final (docs/03 "Language").
 */
export const FAQ = {
  title: "Questions about SpeakYield",
  titleHi: "बोलकर बेचें: आम सवाल",
  lead: "Plain answers about what works today, what we are building and where the prices come from.",
  items: [
    {
      q: "What is SpeakYield?",
      a: "SpeakYield is a Hindi voice agent for smallholder farmers in Bihar. Today it is a web app: a farmer asks for a crop's price aloud or taps its photo, and hears today's mandi price with its market, date and source. We are building a version that farmers will reach with an ordinary phone call.",
      qHi: "बोलकर बेचें क्या है?",
      aHi: "बोलकर बेचें बिहार के छोटे किसानों के लिए हिंदी में बोलने वाला सहायक है। आज यह एक वेब ऐप है: किसान फ़सल का भाव बोलकर पूछता है या फ़सल की फ़ोटो दबाता है, और मंडी का नाम, तारीख़ और स्रोत के साथ आज का भाव सुनता है। हम इसे ऐसा बना रहे हैं कि किसान इसे साधारण फ़ोन कॉल से इस्तेमाल कर सकें।",
    },
    {
      q: "Who is it for?",
      a: "Smallholder farmers in Samastipur, Bihar, starting with villages around Malti. Buyers and farmer producer organisations will use it to find crops once selling goes live.",
      qHi: "यह किसके लिए है?",
      aHi: "समस्तीपुर, बिहार के छोटे किसानों के लिए, शुरुआत मालती के आसपास के गाँवों से। बिक्री शुरू होने पर ख़रीदार और किसान उत्पादक संगठन भी इससे फ़सल ढूँढ सकेंगे।",
    },
    {
      q: "Is it free for farmers?",
      a: "Yes. The web app asks a farmer for no payment, no sign in, no name and no password.",
      qHi: "क्या किसानों के लिए यह मुफ़्त है?",
      aHi: "हाँ। वेब ऐप किसान से न पैसे माँगता है, न लॉगिन, न नाम, न पासवर्ड।",
    },
    {
      q: "Where do the prices come from?",
      a: "From Agmarknet's daily mandi prices, published through data.gov.in, refreshed every evening. Every price is shown and spoken with its market, its date and its source, and a price older than three days is marked as old. When no market has reported a price, the app says so instead of guessing.",
      qHi: "भाव कहाँ से आते हैं?",
      aHi: "सरकार की एगमार्कनेट मंडी रिपोर्ट से, जो data.gov.in पर रोज़ छपती है और हर शाम ऐप में आती है। हर भाव के साथ मंडी, तारीख़ और स्रोत बताया जाता है, और तीन दिन से पुराना भाव पुराना कहा जाता है। जब किसी मंडी का भाव नहीं आया हो, तो ऐप अंदाज़ा नहीं लगाता, साफ़ बता देता है।",
    },
    {
      q: "Which crops and markets does it cover?",
      a: "Seven crops: pointed gourd (parwal), okra (bhindi), cauliflower (phool gobhi), cucumber (kheera), green chilli (mirch), potato (aloo) and maize (makka). Five markets: the Bazar Samiti in Samastipur, Tajpur, Teghra, Bhagwanpur Mandi in Muzaffarpur, and Khagaria.",
      qHi: "कौन सी फ़सलें और मंडियाँ हैं?",
      aHi: "सात फ़सलें: परवल, भिंडी, फूलगोभी, खीरा, मिर्च, आलू और मक्का। पाँच मंडियाँ: समस्तीपुर बाज़ार समिति, ताजपुर, तेघड़ा, भगवानपुर (मुज़फ़्फ़रपुर) और खगड़िया।",
    },
    {
      q: "Does it work without reading or typing?",
      a: "Yes. The farmer speaks in Hindi or taps a crop photo, and the answer is spoken as well as shown. If speech is not understood, the crop photos are there to tap.",
      qHi: "क्या बिना पढ़े और बिना लिखे चलता है?",
      aHi: "हाँ। किसान हिंदी में बोलता है या फ़सल की फ़ोटो दबाता है, और जवाब सुनाया भी जाता है और दिखाया भी। अगर बोली समझ न आए, तो फ़सल की फ़ोटो दबाने का रास्ता हमेशा रहता है।",
    },
    {
      q: "Can farmers call it on the phone?",
      a: "Not yet. A voice agent that farmers reach by an ordinary phone call is what we are building next, and there is no number to call until it works. The web app is the first channel on the same core.",
      qHi: "क्या किसान इसे फ़ोन पर कॉल कर सकते हैं?",
      aHi: "अभी नहीं। साधारण फ़ोन कॉल से चलने वाला सहायक हम आगे बना रहे हैं, और जब तक वह चालू नहीं होता तब तक कोई नंबर नहीं दिया जाएगा। वेब ऐप उसी का पहला रूप है।",
    },
    {
      q: "How will buyers be verified?",
      a: "When selling opens, a buyer will sign up with their name, town, phone number and the crops they buy, and the team will check and approve them before any farmer's number is shown. Buyer sign up is not open yet; buyers can write to us in the meantime.",
      qHi: "ख़रीदारों की जाँच कैसे होगी?",
      aHi: "बिक्री शुरू होने पर ख़रीदार अपना नाम, शहर, फ़ोन नंबर और ख़रीदी जाने वाली फ़सलें देकर जुड़ेगा, और किसी किसान का नंबर दिखने से पहले टीम उसकी जाँच करके मंज़ूरी देगी। ख़रीदारों का जुड़ना अभी शुरू नहीं हुआ है; तब तक वे हमें ईमेल कर सकते हैं।",
    },
    {
      q: "What happens to what a farmer says?",
      a: "The recording is sent to a speech service to be turned into text and is not kept. The text and timings of each question are kept so the team can check the answers. The app never asks for OTP, bank or Aadhaar details.",
      qHi: "किसान जो बोलता है, उसका क्या होता है?",
      aHi: "आवाज़ को लिखे हुए शब्दों में बदलने के लिए भेजा जाता है, और रिकॉर्डिंग रखी नहीं जाती। हर सवाल के शब्द और समय रखे जाते हैं ताकि टीम जवाबों की जाँच कर सके। ऐप कभी OTP, बैंक या आधार की जानकारी नहीं माँगता।",
    },
    {
      q: "Who built it, and how can I reach you?",
      a: "Team SpeakYield, in Samastipur, Bihar. Write to kumardurgesh.web@gmail.com.",
      qHi: "इसे किसने बनाया, और संपर्क कैसे करें?",
      aHi: "टीम बोलकर बेचें (SpeakYield), समस्तीपुर, बिहार। ईमेल: kumardurgesh.web@gmail.com",
    },
  ],
} as const;
