/**
 * Every word and figure on the public pages (docs/10, D44), in one place so the page, /faq and the
 * structured data can never disagree (docs/12 §3.5). The home page is in Hindi and English; each
 * entry carries both (`hi`, `en`), and the page shows one at a time.
 *
 * Rules kept here:
 * - The home page shows the vision as what SpeakYield does, in the present tense, with no "soon"
 *   or "in progress" (D46 e): the early-access form says it is not open yet. Only the live price and
 *   the mandi bars claim to be live, and they are real data. The FAQ says plainly what works today
 *   and what is being built. No phone number is shown until one works (D42).
 * - Every figure carries its source and date: a feed price from Agmarknet, or the team's own
 *   interviews (RESEARCH.md §10). The live price comes from the database with market, date, source.
 * - The name is SpeakYield, never translated: no individual names, no institution, no user counts,
 *   partners or awards.
 */

export const SITE = {
  name: "SpeakYield",
  nameHi: "बोलकर बेचें",
  /** The one fixed description (docs/12 §3.5). */
  description:
    "Farmers ask mandi prices and sell by voice in Hindi. Private buyers in any city buy straight from the farmer's home, with pickup.",
  team: "Team SpeakYield",
  email: "support@speakyield.tech",
} as const;

export const MAILTO = {
  contact: `mailto:${SITE.email}`,
} as const;

/** A string in both page languages. */
export type Both = { readonly hi: string; readonly en: string };

/**
 * The home page (D44, D46): five steps on the grain stage, then the early-access form. One line a
 * step; the grain draws the name, a telephone, the price, the bars and a pickup truck.
 */
export const PAGE = {
  skip: { hi: "सीधे फ़ॉर्म पर जाइए", en: "Skip to the form" },
  language: { hi: "भाषा", en: "Language" },
  storyLabel: { hi: "SpeakYield क्या करता है", en: "What SpeakYield does" },
  join: { hi: "जुड़िए", en: "Get early access" },
  joinShort: { hi: "जुड़िए", en: "Join" },
  openApp: { hi: "ऐप खोलिए", en: "Open the web app" },
  faq: { hi: "सवाल-जवाब", en: "FAQ" },
  listen: { hi: "सुनिए", en: "Listen" },
  pause: { hi: "रोकिए", en: "Pause" },
  hero: {
    title: { hi: "बोलकर बेचें", en: "Sell by speaking" },
    line: { hi: "बस बोलिए: भाव जानिए, फ़सल बेचिए। ख़रीदार सीधे आपके खेत से ख़रीदते हैं।", en: "Farmers ask prices and sell by voice. Buyers buy straight from the farm." },
  },
  call: {
    title: { hi: "एक कॉल में सौदा पक्का", en: "One call, deal done" },
    line: {
      hi: "आप फ़ोन पर बोलिए, हम उसी कॉल पर ख़रीदार जोड़ते हैं। भाव वहीं तय, सौदा वहीं पक्का।",
      en: "You call and speak; we bring a buyer onto the same call. The price is agreed and the deal is done.",
    },
  },
  live: {
    tag: { hi: "अभी चालू", en: "Live today" },
    market: { hi: "मंडी", en: "Mandi" },
    date: { hi: "तारीख़", en: "Date" },
    source: { hi: "कहाँ से", en: "Source" },
    perUnit: { kg: "प्रति किलो", quintal: "प्रति क्विंटल" },
    none: { hi: "अभी भाव नहीं आ पाया। ऐप में पूछ लीजिए।", en: "The price could not be loaded just now. Ask in the app." },
    noReport: { hi: "पास की किसी मंडी से हाल में भाव नहीं आया। ऐप अंदाज़े से भाव नहीं बताता।", en: "No nearby mandi has reported a price lately. The app says so instead of guessing." },
  },
  compare: {
    title: { hi: "एक ही दिन, हर मंडी में अलग भाव", en: "Same day, a different price at each mandi" },
    unit: { kg: { hi: "रुपये प्रति किलो", en: "₹ a kg" }, quintal: { hi: "रुपये प्रति क्विंटल", en: "₹ a quintal" } },
    source: { hi: "एगमार्कनेट", en: "Agmarknet" },
    none: { hi: "पिछले दो हफ़्ते में पास की दो मंडियों से एक ही दिन का भाव नहीं आया।", en: "No two mandis nearby reported the same crop on the same day in the last two weeks." },
  },
  buyers: {
    title: { hi: "हर शहर के ख़रीदार", en: "Buyers from every city" },
    line: {
      hi: "अपने शहर और दूसरे शहरों के ख़रीदार आपकी फ़सल घर से ही ख़रीदते हैं। गाड़ी हमारी हो या उनकी, फ़सल घर से उठती है।",
      en: "Buyers in your city and other cities buy from your home. We pick it up, or they do.",
    },
  },
  form: {
    title: { hi: "सबसे पहले जुड़िए", en: "Get early access" },
    trust: { hi: "बिल्कुल मुफ़्त। हम OTP, बैंक या आधार की जानकारी कभी नहीं माँगते।", en: "Free. We never ask for an OTP, bank or Aadhaar details." },
    name: { hi: "आपका नाम", en: "Your name" },
    contact: { hi: "मोबाइल नंबर या ईमेल", en: "Phone or email" },
    role: { hi: "आप कौन हैं", en: "I am" },
    roles: {
      farmer: { hi: "किसान", en: "A farmer" },
      buyer: { hi: "ख़रीदार या FPO", en: "A buyer or FPO" },
      investor: { hi: "निवेशक", en: "An investor" },
      partner: { hi: "पार्टनर", en: "A partner" },
    },
    interest: { hi: "किसमें दिलचस्पी है", en: "Early access to" },
    interests: {
      call: { hi: "फ़ोन पर सौदा", en: "Deals on a phone call" },
      compare: { hi: "मंडियों के भाव", en: "Compare mandis" },
      sell: { hi: "फ़सल बेचना", en: "Sell to buyers" },
      buy: { hi: "खेत से ख़रीदना", en: "Buy from farms" },
      updates: { hi: "निवेश की जानकारी", en: "Investor updates" },
    },
    message: { hi: "कुछ और कहना हो तो (ज़रूरी नहीं)", en: "Anything else (optional)" },
    errors: {
      name: { hi: "अपना नाम लिखिए।", en: "Write your name." },
      contact: { hi: "10 अंकों का मोबाइल नंबर या ईमेल लिखिए।", en: "Use a 10 digit mobile number or an email address." },
      role: { hi: "बताइए आप कौन हैं।", en: "Choose who you are." },
    },
    sending: { hi: "भेज रहे हैं", en: "Sending" },
    done: { hi: "आपका संदेश मिल गया। जवाब support@speakyield.tech से आएगा।", en: "Request received. We will reply from support@speakyield.tech." },
    again: { hi: "एक और भेजिए", en: "Send another" },
    tooMany: { hi: "एक घंटे में बहुत बार भेजा गया। थोड़ी देर बाद फिर भेजिए।", en: "Too many requests in an hour. Please try again later." },
    failed: {
      hi: "अभी नहीं भेज पाए। support@speakyield.tech पर लिखिए, या थोड़ी देर में फिर कोशिश कीजिए।",
      en: "It could not be sent just now. Write to support@speakyield.tech, or try again in a moment.",
    },
  },
  footer: {
    place: { hi: "SpeakYield", en: "SpeakYield" },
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
  titleHi: "SpeakYield: आम सवाल",
  lead: "Plain answers about what works today, what we are building and where the prices come from.",
  items: [
    {
      q: "What is SpeakYield?",
      a: "SpeakYield connects smallholder farmers with buyers. Today it is a web app: a farmer asks for a crop's price aloud or taps its photo, and hears the mandi price with its market, date and source. We are building the rest: private buyers in the farmer's city and in other cities who buy from the farmer's home, and a version farmers reach with an ordinary phone call.",
      qHi: "SpeakYield क्या है?",
      aHi: "SpeakYield छोटे किसानों को ख़रीदारों से जोड़ता है। आज यह एक वेब ऐप है: किसान फ़सल का भाव बोलकर पूछता है या फ़सल की फ़ोटो दबाता है, और मंडी का नाम, तारीख़ और स्रोत के साथ भाव सुनता है। आगे हम बना रहे हैं: अपने शहर और दूसरे शहरों के निजी ख़रीदार, जो किसान के घर से फ़सल ख़रीदेंगे, और साधारण फ़ोन कॉल से चलने वाला रूप।",
    },
    {
      q: "Who is it for?",
      a: "Smallholder farmers, and the private buyers, traders and farmer producer organisations who buy from them, in the farmer's own city and in other cities. Buying opens later; buyers can ask for early access now.",
      qHi: "यह किसके लिए है?",
      aHi: "छोटे किसानों के लिए, और उनसे ख़रीदने वाले निजी ख़रीदारों, व्यापारियों और किसान उत्पादक संगठनों के लिए, किसान के अपने शहर में और दूसरे शहरों में भी। ख़रीदारी बाद में शुरू होगी; ख़रीदार अभी फ़ॉर्म से जुड़ सकते हैं।",
    },
    {
      q: "Is it free for farmers?",
      a: "Yes. The web app asks a farmer for no payment, no sign in, no name and no password.",
      qHi: "क्या किसानों के लिए यह मुफ़्त है?",
      aHi: "हाँ। वेब ऐप किसान से न पैसे माँगता है, न लॉगिन, न नाम, न पासवर्ड।",
    },
    {
      q: "Where do the prices come from?",
      a: "From Agmarknet's daily mandi prices, published through data.gov.in, read every hour through the day. Every price is shown and spoken with its market, its date and its source, and a price older than three days is marked as old. When no market has reported a price, the app says so instead of guessing.",
      qHi: "भाव कहाँ से आते हैं?",
      aHi: "सरकार की एगमार्कनेट मंडी रिपोर्ट से, जो data.gov.in पर छपती है और दिन भर हर घंटे ऐप में आती है। हर भाव के साथ मंडी, तारीख़ और स्रोत बताया जाता है, और तीन दिन से पुराना भाव पुराना कहा जाता है। जब किसी मंडी का भाव नहीं आया हो, तो ऐप अंदाज़ा नहीं लगाता, साफ़ बता देता है।",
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
      q: "How will the crop reach the buyer?",
      a: "The buyer will collect it from the farmer's home, with our pickup or their own. The farmer will not have to travel to the mandi. This is being built; there is no pickup yet.",
      qHi: "फ़सल ख़रीदार तक कैसे पहुँचेगी?",
      aHi: "ख़रीदार फ़सल किसान के घर से उठवाएगा, हमारी गाड़ी से या अपनी। किसान को मंडी नहीं जाना पड़ेगा। यह अभी बन रहा है; अभी कोई पिकअप नहीं है।",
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
      a: "Team SpeakYield. Write to support@speakyield.tech, or fill in the early-access form on the home page.",
      qHi: "इसे किसने बनाया, और संपर्क कैसे करें?",
      aHi: "टीम SpeakYield। ईमेल: support@speakyield.tech, या होम पेज पर फ़ॉर्म भरिए।",
    },
  ],
} as const;
