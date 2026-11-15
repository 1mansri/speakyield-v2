import { describe, expect, it } from "vitest";
import type { AudioClip } from "@/core/domain/audio";
import { SttError, type SpeechToText, type SttFailure } from "@/core/ports/speechToText";
import { InMemoryStt } from "./inMemoryStt";
import { SarvamStt } from "./sarvamStt";

/** Both adapters pass the same behaviour checks (CLAUDE.md: every adapter has a fake and a contract test). */

type Harness = { stt: SpeechToText; say(text: string): void; failNext(kind: SttFailure): void };

/** Plays Sarvam's REST endpoint as documented, and checks each request has the documented shape. */
function fakeSarvamFetch() {
  const queue: string[] = [];
  let failure: SttFailure | null = null;
  const seen: { url: string; key: string | null; fields: Record<string, string>; fileType: string; fileName: string }[] = [];

  const fetchImpl: typeof fetch = async (input, init) => {
    const form = init?.body as FormData;
    const file = form.get("file") as File;
    const fields: Record<string, string> = {};
    form.forEach((v, k) => {
      if (typeof v === "string") fields[k] = v;
    });
    seen.push({ url: String(input), key: new Headers(init?.headers).get("api-subscription-key"), fields, fileType: file.type, fileName: file.name });

    if (failure === "timeout") {
      failure = null;
      // Never answers; the adapter's AbortSignal ends the wait.
      return new Promise<Response>((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal!.reason)));
    }
    if (failure) {
      const status = failure === "rejected" ? 400 : 503;
      failure = null;
      return Response.json({ error: { message: "x", code: "invalid_request_error", request_id: null } }, { status });
    }
    if (file.size === 0) return Response.json({ error: { message: "empty", code: "invalid_request_error" } }, { status: 400 });
    return Response.json({ request_id: "r1", transcript: ` ${queue.shift() ?? ""} `, language_code: "hi-IN", timestamps: null });
  };

  return {
    fetchImpl,
    seen,
    say: (t: string) => queue.push(t),
    failNext: (k: SttFailure) => {
      failure = k;
    },
  };
}

const sarvam = fakeSarvamFetch();

const harnesses: Record<string, () => Harness> = {
  sarvam: () => ({
    stt: new SarvamStt({ apiKey: "test-key-123", baseUrl: "https://sarvam.test", model: "saaras:v4", mode: "transcribe", timeoutMs: 50, fetch: sarvam.fetchImpl }),
    say: sarvam.say,
    failNext: sarvam.failNext,
  }),
  "in-memory": () => {
    const stt = new InMemoryStt();
    return { stt, say: (t) => stt.say(t), failNext: (k) => stt.failNext(k) };
  },
};

const clip = (bytes = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3])): AudioClip => ({ bytes, mime: "audio/webm;codecs=opus", durationMs: 2_000, sampleRateHz: null });
const hint = { languageCode: "hi-IN", keyterms: ["परवल", "भिंडी"] };

async function failureOf(p: Promise<unknown>): Promise<SttFailure | "no error"> {
  try {
    await p;
    return "no error";
  } catch (e) {
    expect(e).toBeInstanceOf(SttError);
    return (e as SttError).kind;
  }
}

for (const [name, make] of Object.entries(harnesses)) {
  describe(`speech-to-text contract: ${name}`, () => {
    it("returns the transcript, trimmed, and names its vendor", async () => {
      const h = make();
      h.say("आज परवल का भाव क्या है");
      const t = await h.stt.transcribe(clip(), hint);
      expect(t).toEqual({ text: "आज परवल का भाव क्या है", vendor: h.stt.vendor });
    });

    it.each(["timeout", "unavailable", "rejected"] as const)("reports a %s failure as an SttError of that kind", async (kind) => {
      const h = make();
      h.failNext(kind);
      expect(await failureOf(h.stt.transcribe(clip(), hint))).toBe(kind);
    });

    it("rejects an empty clip", async () => {
      expect(await failureOf(make().stt.transcribe(clip(new Uint8Array()), hint))).toBe("rejected");
    });
  });
}

describe("Sarvam request shape (docs.sarvam.ai speech-to-text)", () => {
  it("posts the clip with model, mode, language, key header and keyterms as a JSON array", async () => {
    const h = harnesses.sarvam!();
    h.say("x");
    await h.stt.transcribe(clip(), { languageCode: "hi-IN", keyterms: ["परवल", "परवल", "", "x".repeat(65)] });
    const req = sarvam.seen.at(-1)!;
    expect(req.url).toBe("https://sarvam.test/speech-to-text");
    expect(req.key).toBe("test-key-123");
    expect(req.fields).toMatchObject({ model: "saaras:v4", mode: "transcribe", language_code: "hi-IN", keyterms: JSON.stringify(["परवल"]) });
    expect(req.fileType).toBe("audio/webm");
    expect(req.fileName).toBe("clip.webm");
  });
});
