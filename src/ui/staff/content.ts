import type { Vehicle } from "@/core/domain/staff";

/**
 * Words on the buyer and delivery-partner pages (D48, docs/07 B1): plain Hindi for traders and
 * drivers in Samastipur, the same voice as the app, digits in Latin. The admin page is for the team
 * and stays in English (docs/03). Nothing here promises what is not built: offers arrive in B2,
 * pickups in B5.
 */
export const STAFF_TEXT = {
  join: {
    title: "आप क्या करते हैं?",
    lead: "एक चुनिए. बाद में बदलना हो तो हमें लिखिए.",
    buyer: { title: "फ़सल ख़रीदते हैं", body: "किसानों से सीधे सब्ज़ी और अनाज ख़रीदने के लिए." },
    partner: { title: "माल पहुँचाते हैं", body: "किसान के घर से ख़रीदार तक माल ले जाने के लिए." },
  },
  buyer: {
    formTitle: "ख़रीदार की जानकारी",
    formLead: "यह जानकारी हमारी टीम जाँचेगी. मंज़ूरी के बाद ही किसान आपका भाव सुन पाएँगे.",
    businessName: "दुकान या कारोबार का नाम",
    town: "शहर या क़स्बा",
    phone: "मोबाइल नंबर",
    phoneHint: "सौदे के लिए हमारा AI एजेंट इसी नंबर पर कॉल करेगा.",
    crops: "आप क्या-क्या ख़रीदते हैं?",
    market: "माल कहाँ पहुँचना चाहिए?",
    marketHint: "इसी से किसान के गाँव से दूरी और भाड़ा निकलेगा.",
    gstin: "GSTIN (हो तो)",
    notice:
      "आपका नंबर और जानकारी SpeakYield में सुरक्षित रखी जाएगी. सौदा पक्का होने के बाद ही किसान को आपका नंबर दिखेगा. खाता हटवाने के लिए support@speakyield.tech पर लिखिए.",
    save: "जानकारी भेजें",
    saveAgain: "बदलाव सहेजें",
  },
  partner: {
    formTitle: "डिलीवरी पार्टनर की जानकारी",
    formLead: "यह जानकारी हमारी टीम जाँचेगी. मंज़ूरी के बाद आपके इलाक़े के पिकअप यहाँ दिखेंगे.",
    name: "आपका नाम",
    phone: "मोबाइल नंबर",
    phoneHint: "नया काम आने पर इसी नंबर पर कॉल या सूचना आएगी.",
    vehicle: "आपकी गाड़ी",
    capacity: "एक बार में कितना माल ले जा सकते हैं? (किलो में)",
    capacityHint: "जैसे 500 या 1000. 50 से 20000 किलो तक.",
    villages: "किन गाँवों से माल उठा सकते हैं?",
    notice:
      "आपका नंबर और जानकारी SpeakYield में सुरक्षित रखी जाएगी. काम पक्का होने के बाद ही किसान और ख़रीदार को आपका नंबर दिखेगा. खाता हटवाने के लिए support@speakyield.tech पर लिखिए.",
    save: "जानकारी भेजें",
    saveAgain: "बदलाव सहेजें",
  },
  vehicles: {
    motorcycle: "मोटरसाइकिल",
    e_rickshaw: "ई-रिक्शा",
    auto: "ऑटो",
    pickup: "पिकअप",
    tractor: "ट्रैक्टर",
    truck: "ट्रक",
  } satisfies Record<Vehicle, string>,
  agree: "मैं सहमत हूँ",
  status: {
    pending: { title: "जाँच चल रही है", body: "आपकी जानकारी मिल गई है. टीम जाँच करके मंज़ूरी देगी." },
    approvedBuyer: { title: "खाता मंज़ूर है", body: "भाव डालने की सुविधा इसी पन्ने पर आएगी." },
    approvedPartner: { title: "खाता मंज़ूर है", body: "आपके इलाक़े के पिकअप इसी पन्ने पर आएँगे." },
    blocked: { title: "खाता रुका हुआ है", body: "जानकारी के लिए support@speakyield.tech पर लिखिए." },
  },
  details: { name: "नाम", town: "शहर", phone: "नंबर", crops: "फ़सलें", market: "माल पहुँचेगा", vehicle: "गाड़ी", capacity: "क्षमता", villages: "गाँव" },
  edit: "जानकारी बदलें",
  kg: "किलो",
  errors: {
    businessName: "नाम लिखिए.",
    town: "शहर का नाम लिखिए.",
    name: "नाम लिखिए.",
    phone: "10 अंकों का मोबाइल नंबर लिखिए.",
    cropIds: "कम से कम एक फ़सल चुनिए.",
    receivingMarketId: "एक जगह चुनिए.",
    gstin: "GSTIN 15 अक्षरों का होता है. जाँच कर लिखिए, या ख़ाली छोड़िए.",
    vehicle: "गाड़ी चुनिए.",
    capacityKg: "50 से 20000 के बीच किलो लिखिए.",
    serviceVillageIds: "कम से कम एक गाँव चुनिए.",
    agreed: "आगे बढ़ने के लिए सहमति दीजिए.",
    phoneTaken: "यह नंबर किसी और खाते में दर्ज है. अपना नंबर लिखिए.",
    otherRole: "यह खाता दूसरी भूमिका में दर्ज है.",
    failed: "जानकारी नहीं भेजी जा सकी. नेट देखकर फिर कोशिश कीजिए.",
  },
} as const;
