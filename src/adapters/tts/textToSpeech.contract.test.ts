import { describe, expect, it } from "vitest";
import { TtsError, type TextToSpeech } from "@/core/ports/textToSpeech";
import { InMemoryTts } from "./inMemoryTts";
import { SarvamTts } from "./sarvamTts";

type Failure = TtsError["kind"];
type Harness = { tts: TextToSpeech; failNext(kind: Failure): void };

/** Plays Sarvam's REST text-to-speech as documented and records each request body. */
function fakeSarvam() {
  let failure: Failure | null = null;
  const bodies: Record<string, unknown>[] = [];
  const keys: (string | null)[] = [];
  const fetchImpl: typeof fetch = async (_url, init) => {
    keys.push(new Headers(init?.headers).get("api-subscription-key"));
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    if (failure === "timeout") {
      failure = null;
      return new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason)));
    }
    if (failure) {
      const status = failure === "rejected" ? 400 : 429;
      failure = null;
      return Response.json({ error: { message: "x", code: "rate_limit_exceeded_error" } }, { status });
    }
    return Response.json({ request_id: "r1", audios: [Buffer.from("fake-aac-bytes").toString("base64")] });
  };
  return { fetchImpl, bodies, keys, failNext: (k: Failure) => (failure = k) };
}

const sarvam = fakeSarvam();
const options = { apiKey: "key-12345678", baseUrl: "https://sarvam.test", model: "bulbul:v3", speaker: "ishita", pace: 0.9, sampleRateHz: 16_000, codec: "aac" as const, timeoutMs: 50 };

const harnesses: Record<string, () => Harness> = {
  sarvam: () => ({ tts: new SarvamTts({ ...options, fetch: sarvam.fetchImpl }), failNext: (k) => sarvam.failNext(k) }),
  "in-memory": () => {
    const tts = new InMemoryTts();
    return { tts, failNext: (k) => tts.failNext(k) };
  },
};

async function failureOf(p: Promise<unknown>): Promise<Failure | "no error"> {
  try {
    await p;
    return "no error";
  } catch (e) {
    expect(e).toBeInstanceOf(TtsError);
    return (e as TtsError).kind;
  }
}

for (const [name, make] of Object.entries(harnesses)) {
  describe(`text-to-speech contract: ${name}`, () => {
    it("returns non-empty audio with its type and file extension, and names its voice", async () => {
      const h = make();
      const asset = await h.tts.synthesize("नमस्ते. फ़सल का भाव पूछिए.");
      expect(asset.bytes.length).toBeGreaterThan(0);
      expect(asset).toMatchObject({ mime: "audio/aac", extension: "aac" });
      expect(h.tts.voiceId.length).toBeGreaterThan(0);
    });

    it.each(["timeout", "unavailable", "rejected"] as const)("reports a %s failure as a TtsError of that kind", async (kind) => {
      const h = make();
      h.failNext(kind);
      expect(await failureOf(h.tts.synthesize("नमस्ते"))).toBe(kind);
    });

    it.each(["", "  ", "क".repeat(2_501)])("refuses text that is empty or too long", async (text) => {
      expect(await failureOf(make().tts.synthesize(text))).toBe("rejected");
    });
  });
}

describe("Sarvam request shape (docs.sarvam.ai text-to-speech)", () => {
  it("sends text, Hindi, model, speaker, pace, sample rate and AAC, with the key header", async () => {
    const tts = new SarvamTts({ ...options, fetch: sarvam.fetchImpl });
    await tts.synthesize("नमस्ते");
    expect(sarvam.bodies.at(-1)).toEqual({ text: "नमस्ते", language_code: "hi-IN", model: "bulbul:v3", speaker: "ishita", pace: 0.9, speech_sample_rate: 16_000, output_audio_codec: "aac" });
    expect(sarvam.keys.at(-1)).toBe("key-12345678");
    expect(tts.voiceId).toBe("sarvam:bulbul:v3:ishita:pace0.9:aac16000");
  });
});
