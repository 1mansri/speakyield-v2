/**
 * Every word and figure on the public pages (docs/10, D44), in one place so the page, /faq and the
 * structured data can never disagree (docs/12 §3.5). The home page is in Hindi and English; each
 * entry carries both (`hi`, `en`), and the page shows one at a time.
 *
 * Rules kept here:
 * - The phone call is the vision and is written in the future ("will", "we are building"). Nothing
 *   that is not built is described in the present tense, and there is no phone number (D42).
 * - Every figure carries its source and date: a feed price from Agmarknet, or the team's own
 *   interviews (RESEARCH.md §10). The live price comes from the database with market, date, source.
 * - The name is SpeakYield (बोलकर बेचें) only: no individual names, no institution, no user counts,
 *   partners or awards.
 */

export const SITE = {
  name: "SpeakYield",
  nameHi: "बोलकर बेचें",
  /** The one fixed description (docs/12 §3.5). */
  description:
    "SpeakYield is a Hindi voice agent for smallholder farmers in Bihar. It works today as a web app with real mandi prices; a phone line that farmers can call is being built.",
  team: "Team SpeakYield",
  place: "Samastipur, Bihar",
  email: "support@speakyield.tech",
} as const;

export const MAILTO = {
  contact: `mailto:${SITE.email}`,
} as const;

/** A string in both page languages. */
export type Both = { readonly hi: string; readonly en: string };

/**
 * The home page (D44): five steps on the grain stage, then the early-access form. About 25 words a
 * step; the grain draws the word, the question mark, the price, the bars and the telephone.
 */
export const PAGE = {
  skip: { hi: "सीधे फ़ॉर्म पर जाइए", en: "Skip to the form" },
  language: { hi: "भाषा", en: "Language" },
  storyLabel: { hi: "SpeakYield क्या करता है", en: "What SpeakYield does" },
  join: { hi: "जुड़िए", en: "Get early access" },
  openApp: { hi: "ऐप खोलिए", en: "Open the web app" },
  faq: { hi: "आम सवाल", en: "FAQ" },
  listen: { hi: "सुनिए", en: "Listen" },
  pause: { hi: "रोकिए", en: "Pause" },
  hero: {
    title: { hi: "बोलकर बेचें", en: "Sell by speaking" },
    line: { hi: "बोलिए। आज का मंडी भाव सुनिए।", en: "Ask aloud. Hear today's mandi price." },
  },
  problem: {
    title: { hi: "12 किमी", en: "12 km" },
    line: { hi: "आज भाव मंडी के गेट पर ही पता चलता है।", en: "Today the price is known only at the mandi gate." },
    note: { hi: "मालती गाँव से समस्तीपुर मंडी, किसानों से बातचीत", en: "Malti village to Samastipur mandi, from our interviews" },
  },
  live: {
    tag: { hi: "आज चालू", en: "Live today" },
    market: { hi: "मंडी", en: "Mandi" },
    date: { hi: "कब", en: "Date" },
    source: { hi: "स्रोत", en: "Source" },
    none: { hi: "भाव अभी नहीं मिल पाया। ऐप में पूछिए।", en: "The price could not be loaded just now. Ask in the app." },
    noReport: { hi: "पास की किसी मंडी ने हाल में भाव नहीं भेजा। ऐप यही बताता है, अंदाज़ा नहीं लगाता।", en: "No nearby mandi has reported a price lately. The app says so instead of guessing." },
  },
  compare: {
    title: { hi: "एक फ़सल। हर मंडी का अलग भाव।", en: "One crop. A different price at each mandi." },
    line: { hi: "बन रहा है: भाड़ा घटाकर, हाथ में कितना।", en: "In progress: what is left in hand after transport." },
    note: { hi: "हर मंडी का ताज़ा भाव, एगमार्कनेट", en: "each mandi's latest price, Agmarknet" },
    none: { hi: "इस हफ़्ते पास की मंडियों से भाव नहीं आए।", en: "The mandis nearby sent no prices this week." },
  },
  call: {
    title: { hi: "एक फ़ोन कॉल। ख़रीदार लाइन पर।", en: "One phone call. The buyer on the line." },
    line: { hi: "हम बना रहे हैं: किसी भी फ़ोन से, कीपैड वाले से भी।", en: "We are building this for any phone, even a keypad one." },
  },
  form: {
    title: { hi: "सबसे पहले पाइए", en: "Get early access" },
    trust: { hi: "मुफ़्त। OTP, बैंक या आधार कभी नहीं माँगते।", en: "Free. We never ask for an OTP, bank or Aadhaar details." },
    name: { hi: "आपका नाम", en: "Your name" },
    contact: { hi: "फ़ोन या ईमेल", en: "Phone or email" },
    role: { hi: "मैं हूँ", en: "I am" },
    roles: {
      farmer: { hi: "किसान", en: "A farmer" },
      buyer: { hi: "ख़रीदार या FPO", en: "A buyer or FPO" },
      investor: { hi: "निवेशक", en: "An investor" },
      partner: { hi: "साझेदार", en: "A partner" },
    },
    interest: { hi: "पहले क्या चाहिए", en: "Early access to" },
    interests: {
      call: { hi: "फ़ोन कॉल", en: "The phone call" },
      compare: { hi: "मंडी तुलना", en: "Compare mandis" },
      sell: { hi: "बोलकर बेचना", en: "Sell by voice" },
      updates: { hi: "निवेशक अपडेट", en: "Investor updates" },
    },
    message: { hi: "कुछ और (ज़रूरी नहीं)", en: "Anything else (optional)" },
    errors: {
      name: { hi: "अपना नाम लिखिए।", en: "Write your name." },
      contact: { hi: "10 अंकों का मोबाइल नंबर या ईमेल लिखिए।", en: "Use a 10 digit mobile number or an email address." },
      role: { hi: "बताइए आप कौन हैं।", en: "Choose who you are." },
    },
    sending: { hi: "भेज रहे हैं", en: "Sending" },
    done: { hi: "अनुरोध मिल गया। जवाब support@speakyield.tech से आएगा।", en: "Request received. We will reply from support@speakyield.tech." },
    again: { hi: "एक और भेजिए", en: "Send another" },
    tooMany: { hi: "एक घंटे में बहुत अनुरोध आ गए। थोड़ी देर बाद भेजिए।", en: "Too many requests in an hour. Please try again later." },
    failed: {
      hi: "अभी भेज नहीं पाए। support@speakyield.tech पर लिखिए, या थोड़ी देर में फिर भेजिए।",
      en: "It could not be sent just now. Write to support@speakyield.tech, or try again in a moment.",
    },
  },
  footer: {
    place: { hi: "SpeakYield, समस्तीपुर, बिहार", en: "SpeakYield, Samastipur, Bihar" },
  },
} as const;

/** English names of the app's crops, for the live price in English. */
export const CROP_EN: Record<string, string> = {
  parwal: "Parwal",
  bhindi: "Okra",
  "phool-gobhi": "Cauliflower",
  kheera: "Cucumber",
  mirch: "Green chilli",
  aloo: "Potato",
  makka: "Maize",
};

export const UNIT_EN = { kg: "a kg", quintal: "a quintal" } as const;
export const SOURCE_EN = { agmarknet: "Agmarknet", field_report: "Reported from the field" } as const;

/** The story lines the voice speaks (src/ui/content/story.ts), in English, line by line. */
export const STORY_EN = [
  "Hello! No more trips to the mandi just to learn the price.",
  "I will tell you the mandi price every day.",
  "Just press the red button and ask,",
  "What is the price of parwal today?",
  "I will tell you the price, with the mandi's name and the date.",
  "Soon you will sell by speaking too; buyers will call you themselves.",
  "It is free, and it will not harm your phone.",
  "We never ask for an OTP, bank or Aadhaar details.",
] as const;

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
      a: "When selling opens, a buyer will sign up with their name, town, phone number and the crops they buy, and the team will check and approve them before any farmer's number is shown. Buyer sign up is not open yet; buyers can ask for early access on the home page in the meantime.",
      qHi: "ख़रीदारों की जाँच कैसे होगी?",
      aHi: "बिक्री शुरू होने पर ख़रीदार अपना नाम, शहर, फ़ोन नंबर और ख़रीदी जाने वाली फ़सलें देकर जुड़ेगा, और किसी किसान का नंबर दिखने से पहले टीम उसकी जाँच करके मंज़ूरी देगी। ख़रीदारों का जुड़ना अभी शुरू नहीं हुआ है; तब तक वे होम पेज के फ़ॉर्म से जुड़ सकते हैं।",
    },
    {
      q: "What happens to what a farmer says?",
      a: "The recording is sent to a speech service to be turned into text and is not kept. The text and timings of each question are kept so the team can check the answers. The app never asks for OTP, bank or Aadhaar details.",
      qHi: "किसान जो बोलता है, उसका क्या होता है?",
      aHi: "आवाज़ को लिखे हुए शब्दों में बदलने के लिए भेजा जाता है, और रिकॉर्डिंग रखी नहीं जाती। हर सवाल के शब्द और समय रखे जाते हैं ताकि टीम जवाबों की जाँच कर सके। ऐप कभी OTP, बैंक या आधार की जानकारी नहीं माँगता।",
    },
    {
      q: "Who built it, and how can I reach you?",
      a: "Team SpeakYield, in Samastipur, Bihar. Write to support@speakyield.tech, or fill in the early-access form on the home page.",
      qHi: "इसे किसने बनाया, और संपर्क कैसे करें?",
      aHi: "टीम बोलकर बेचें (SpeakYield), समस्तीपुर, बिहार। ईमेल: support@speakyield.tech, या होम पेज पर फ़ॉर्म भरिए।",
    },
  ],
} as const;
