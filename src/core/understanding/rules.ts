import type { IntentKind } from "./intent";
import { normalise, tokens } from "./normalise";

/**
 * Keyword rules (docs/05 §3 step 3), tried in order; the first that fires decides the kind.
 * Patterns run on the normalised sentence (no nukta, anusvara for chandrabindu, single spaces),
 * so "कहाँ" and "कहां", "ज़्यादा" and "ज्यादा" are the same. The more specific question comes
 * first: "कहाँ ज़्यादा भाव मिलेगा" is where to sell, not a price question.
 * YES and NO only count in a short reply, so "नहीं, परवल का भाव" is a price question.
 */

const w = (s: string) => normalise(s);
/** A whole word or phrase, bounded by spaces or the sentence's ends. */
const phrase = (...alternatives: string[]) => new RegExp(`(?:^| )(?:${alternatives.map(w).join("|")})(?= |$)`);
/** A word that starts with the given stem. */
const stem = (...stems: string[]) => new RegExp(`(?:^| )(?:${stems.map(w).join("|")})\\S*`);

interface Rule {
  kind: IntentKind;
  test: (sentence: string, tokenCount: number) => boolean;
}

const WHERE_WORDS = ["कहाँ", "कहा", "किधर", "किस जगह"].map(w).join("|");
const whereToSell = [
  new RegExp(`(?:^| )(?:${WHERE_WORDS})(?: \\S+){0,3} (?:${[w("बेच"), w("ज़्यादा"), w("जादा"), w("अच्छा"), w("बढ़िया")].join("|")})`),
  phrase("किस मंडी", "कौन सी मंडी", "कौनसी मंडी", "कौन मंडी", "where to sell", "kahan bechu", "kahan beche"),
];
const sell = [stem("बेच", "बिक्री", "बिकवा"), phrase("sell", "bechna")];
const askPrice = [
  phrase("भाव", "भाउ", "भव", "रेट", "रेटवा", "दाम", "कीमत", "मूल्य", "मोल", "bhav", "bhaw", "bhao", "rate", "price", "daam", "dam"),
  phrase("क्या चल रहा", "क्या चल रही", "कितने का", "कितना का", "कितने में", "किस भाव"),
];
const help = [phrase("मदद", "सहायता", "समझ नहीं", "समझ में नहीं", "क्या करें", "कैसे करें", "help")];
const repeat = [phrase("दोबारा", "दुबारा", "फिर से", "एक बार और", "फिर बोलिए", "फिर बोलो", "फिर से बोलो", "repeat")];
const yes = [phrase("हाँ", "हा", "हाँ जी", "जी", "जी हाँ", "ठीक है", "ठीक", "सही", "सही है", "बिल्कुल", "ओके", "yes", "ok", "haan")];
const no = [phrase("नहीं", "नही", "ना", "न", "गलत", "मत", "नहीं जी", "no", "nahi")];

const any = (patterns: RegExp[]) => (s: string) => patterns.some((p) => p.test(s));
const SHORT_REPLY = 4;

/** Turning a read-back down: a no, or putting it off. */
const decline = [...no, phrase("रहने दो", "रहने दीजिए", "रहने दें", "छोड़ो", "छोड़िए", "रद्द", "कैंसल", "बाद में", "cancel")];
/** A question back is not a yes, even with "जी" in it ("जी, कितना बताया?"). */
const question = [phrase("कितना", "कितने", "क्या", "कौन", "कब", "क्यों", "कैसे", "दोबारा", "फिर से")];
const ANSWER_MAX_WORDS = 6;

/**
 * Whether a reply to a read-back is a clear yes (D49 b): money changes and a number's confirmation
 * are saved only on one. Any no or putting-off wins ("जी नहीं", "रहने दीजिए, ठीक है" are no); a yes
 * counts only in a short reply with no question in it. Anything else is unclear: the agent asks again.
 */
export function answerOf(text: string): "yes" | "no" | null {
  const s = normalise(text);
  if (any(decline)(s)) return "no";
  const short = tokens(s).length <= ANSWER_MAX_WORDS;
  return short && any(yes)(s) && !any(question)(s) ? "yes" : null;
}

/** A yes that is more than a polite "जी": "जी नहीं" is a plain no, "जी हाँ, नहीं किया" is not. */
const firmYes = [phrase("हाँ", "हा", "जी हाँ", "ठीक है", "सही है", "बिल्कुल", "ओके", "yes", "ok", "haan")];

/**
 * answerOf for a number's confirmation call, where a no throws away the farmer's own registration:
 * a reply with both a yes and a no in it ("जी हाँ, मैंने नहीं किया था", often a misheard "मैंने ही")
 * is unclear, so the agent asks again instead of counting it as a no.
 */
export function confirmationAnswerOf(text: string): "yes" | "no" | null {
  const s = normalise(text);
  if (any(firmYes)(s) && any(no)(s)) return null;
  return answerOf(text);
}

/** Kinds that a crop name alone would also make: these rules sit above the crop fallback. */
export const CONTENT_RULES: Rule[] = [
  { kind: "WHERE_TO_SELL", test: any(whereToSell) },
  { kind: "SELL", test: any(sell) },
  { kind: "ASK_PRICE", test: any(askPrice) },
  { kind: "HELP", test: any(help) },
  { kind: "REPEAT", test: any(repeat) },
];

/** Short replies; checked only when no crop was named. */
export const REPLY_RULES: Rule[] = [
  { kind: "NO", test: (s, n) => n <= SHORT_REPLY && any(no)(s) },
  { kind: "YES", test: (s, n) => n <= SHORT_REPLY && any(yes)(s) },
];
