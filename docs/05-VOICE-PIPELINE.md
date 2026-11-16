# 05 · Voice pipeline

Front-end facts and pitfalls are in `RESEARCH.md` §8.4–8.5. Read them before writing `useRecorder`.

## 1. Capture (browser)

- Request the mic only on the farmer's first tap on the mic button, after the explainer screen (`03`, screen 14), on HTTPS. Never on "शुरू करें": the first price is reached by tapping a crop photo, with no permission prompt (`03` "First visit"). Check the permission state on every visit, since the browser can take it back; if it is gone, show the explainer again.
- In-app browsers: detect them on load. If the microphone cannot work there, the welcome screen shows one big "Chrome में खोलिए" button (an `intent://` link to Chrome with the same address). If denied or unavailable anywhere → tap-only mode. Whether the mic works inside WhatsApp's browser, and whether the link escapes it, must be tested on a real phone.
- `MediaRecorder`; probe `audio/webm;codecs=opus` then `audio/mp4`; send the real MIME type. Mono, 16 kHz if the browser allows.
- Auto-stop: `AnalyserNode` RMS below threshold for 1.2 s after speech has started, or 15 s hard cap. The same level drives the mic ring.
- New-user timings, until the first successful voice turn on that phone: 2 s of end silence instead of 1.2 s, and an 8-second wait for speech to begin (5 s afterwards). No speech in that window is not an error: the app offers help and the tap choices. These numbers are starting points to tune with Samastipur farmers.
- After the app asks a question (quantity, confirm), the mic opens by itself when the reply audio ends, with the same waiting window; taps always work.
- On stop: play the local "सुन लिया" earcon immediately (bundled audio file), then upload.
- One shared `<audio>` element, unlocked on the first tap, plays every reply. The mic is off while it plays.

## 2. Speech-to-text (port `SpeechToText`)

- Primary adapter: Sarvam speech-to-text, language `hi-IN`. Second adapter: Gemini audio transcription with a short instruction to transcribe verbatim in Devanagari. **Check both vendors' current docs for model IDs, accepted formats and length limits before coding; do not rely on memory.**
- The active vendor is one line in `composition/container.ts`, set from the Phase 4 measurement. It is not an environment variable and cannot be switched at run time; the second adapter is used by the evaluation script.
- Published benchmark on real Bihar farmer audio put Google at 16.2% word error and Sarvam at 28.7% (deck slide 8). So Phase 4 measures both on our own clips and the better one becomes the default. Errors that survive are handled by the next step.

## 3. Understanding (pure code first, model second)

Order of work, in `core/understanding`:

1. **Normalise**: strip punctuation, map Devanagari digits and number words (एक…सौ, डेढ़, ढाई, पाँच) to numbers, units (किलो, क्विंटल, कुंतल, मन, बोरा) to canonical units. मन/बोरा are recognised but trigger a clarification ("कितने किलो?") until the local weights are field-confirmed.
2. **Lexicon match**: find crop and market using `crop_aliases` with exact then fuzzy matching (edit distance ≤ 1 on Devanagari; also a small table of known mis-hearings collected from evaluation, e.g. variants of परवल).
3. **Rule intents**: keyword patterns — भाव/रेट/दाम/क्या चल रहा → `ASK_PRICE`; कहाँ बेचूँ/कहाँ ज़्यादा/किधर → `WHERE_TO_SELL`; बेचना है/बेचूँगा/बेचनी → `SELL`; हाँ/जी/ठीक है → `YES`; नहीं/ना/गलत → `NO`; दोबारा/फिर से → `REPEAT`; मदद → `HELP`.
4. **Model fallback** (port `IntentModel`, Claude Haiku): only if no rule fired or a required slot is missing and the text is longer than three words. Forced structured output with enums built from the database; temperature 0; 3 s timeout; the transcript is passed as data inside delimiters with an instruction to ignore any instructions in it. The reply is validated with Zod; anything invalid → `UNKNOWN`.
5. Record `understood_by` (`rule` | `llm` | `none`) in the trace. The share handled by rules is a dossier number (cost and latency story).

```ts
type Intent =
  | { kind: 'ASK_PRICE'; crop?: CropId; market?: MarketId }
  | { kind: 'WHERE_TO_SELL'; crop?: CropId; quantityKg?: number }
  | { kind: 'SELL'; crop?: CropId; quantityKg?: number }
  | { kind: 'YES' } | { kind: 'NO' } | { kind: 'REPEAT' } | { kind: 'HELP' }
  | { kind: 'UNKNOWN' };
```

## 4. Dialogue (pure state machine in `core/dialogue`)

States: `IDLE` · `NEED_CROP(for)` · `NEED_QUANTITY(for, crop)` · `CONFIRM_LISTING(draft)` · `NEED_PHONE(draft)` · `POSTED(listingId)`.

`step(state, intent) → { state, effects[] }` where effects are data, e.g. `ShowPrice{crop}`, `ShowCompare{crop, qty}`, `AskQuantity`, `AskConfirm{draft}`, `AskPhone`, `PostListing{draft, phone}`, `OfferCropChoices`, `Repeat`.

Rules:
- The context carries the last crop, so "कहाँ बेचूँ?" after a price question needs no crop.
- One miss → `OfferCropChoices` (tap). Never two "repeat" prompts in a row. The miss reply blames the app, never the farmer ("मुझसे सुनने में ग़लती हुई").
- Nothing is posted without `YES` in `CONFIRM_LISTING` and a confirmed phone number.
- `NO` always steps back one state; everything is undoable until posted.
- Each intent has a handler object registered in a map (open for extension); `step` itself stays small.

## 5. Replies (templates in `core/replies`, never model-written)

Each template returns `{ speechText, card }` from typed inputs. Examples:

- Price: "{market} मंडी में {dateWord} {crop} का भाव {perKg} रुपये किलो रहा. यह भाव {sourceWord} का है."
- Stale: "…यह भाव {n} दिन पुराना है."
- Compare: "{qty} {crop} {bestMarket} में बेचने पर भाड़ा घटाकर लगभग {net} रुपये हाथ में आएँगे. यह {secondMarket} से {diff} रुपये ज़्यादा है."
- Confirm: "{qty} {crop}, {village} गाँव से. ठीक है?"
- Posted: "आपका माल दर्ज हो गया. यह {n} ख़रीदारों को दिख रहा है. ख़रीदार आपको फ़ोन करेंगे."
- Phone agreement, before the keypad (spoken and shown; draft wording): "ख़रीदार आपको फ़ोन कर सके, इसलिए आपका नंबर चाहिए. यह सिर्फ़ जाँचे हुए ख़रीदार को दिखेगा. इससे आपका कोई नुक़सान नहीं होगा, कोई पैसा नहीं कटेगा, और आप जब चाहें नंबर हटवा सकते हैं. ठीक हो तो नीचे डिब्बे पर निशान लगाइए." The farmer agrees by ticking the box (a tap). A spoken हाँ is not taken as agreement here; the tick, the notice version and the time are recorded.
- Remembered number: "आपका नंबर, जिसके आख़िरी अंक {last4} हैं. क्या यह अब भी आपका नंबर है?"

Numbers are spoken as words generated by a Hindi number formatter with unit tests (₹2,150 → "दो हज़ार एक सौ पचास"). Rounding: net amounts to the nearest ₹10 in speech, exact on the card.

## 6. Text-to-speech (port `TextToSpeech`)

- Sarvam Bulbul, one consistent female voice for the app (`bulbul:v4-flash` `aparna_hi_customer`, pace 0.9, D43), and in the story a separate male voice for the farmer's lines, so the characters never sound alike. Verify model ID, voice names and output format in the docs.
- `cachedTts` decorator: `hash = sha256(voice + text)`; hit (row in `tts_cache`) → return its blob URL; miss → synthesise, `AudioStore.put` to blob storage, insert the `tts_cache` row, return the URL. Fixed phrases (story, greeting, prompts, explainer, errors) are pre-generated by a build script so the first user never waits.
- If synthesis fails: `audioUrl: null`; the card still shows; a retry button appears.

## 7. Latency budget (targets to measure against)

| Step | Target |
|---|---|
| Earcon after end of speech | ≤ 300 ms (local) |
| Upload (10 s clip, ~40 KB opus) | ≤ 600 ms on 3G-like link |
| Speech-to-text | ≤ 1.5 s |
| Understanding (rules) / with model | ≤ 20 ms / ≤ 900 ms |
| Database + pricing | ≤ 150 ms |
| TTS cached / uncached | ≤ 50 ms / ≤ 1.2 s |
| **End of speech → answer audio starts** | **median ≤ 4 s, 90th percentile ≤ 6 s** |

The card renders as soon as the JSON arrives; audio follows.

## 8. Evaluation (Phase 4, scripts in `eval/`)

| What | How | Output |
|---|---|---|
| Recognition accuracy | Run every clip in `eval/clips/` (with human transcripts) through each STT adapter; compute word error rate and, more important, **crop-and-quantity slot accuracy** | table per vendor |
| Intent accuracy | `eval/utterances.jsonl`: 60+ written sentences (real phrasings from clips plus variants) with expected intent and slots; run rules-only and rules+model | accuracy, share handled by rules |
| End-to-end success | For each clip: did the system reach the right screen with the right crop/quantity? | task success % |
| Latency | From `turns.timings` over 50+ live turns on a throttled phone | median and 90th percentile per step |
| Cost | Measured seconds, tokens and characters per turn × published prices | ₹ per query, compared with the ₹7.05/month estimate |

Everything lands in `eval/RESULTS.md` with the date, the clip count and who the speakers were (no names; "8 speakers, Samastipur, phone recordings"). Recording consent must be given for every clip.
