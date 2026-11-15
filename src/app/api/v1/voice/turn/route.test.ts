import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { config } from "@/composition/config";
import { POST } from "./route";

/**
 * The upload limit is enforced on the bytes that arrive, not on the Content-Length the client
 * declares (docs/06). These requests are refused before any vendor or database call.
 */
function oversizedStream(totalBytes: number) {
  let sent = 0;
  const chunk = new Uint8Array(64 * 1024).fill(1);
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= totalBytes) return controller.close();
      controller.enqueue(chunk);
      sent += chunk.byteLength;
    },
  });
}

function voiceRequest(body: ReadableStream<Uint8Array>, headers: Record<string, string>) {
  return new NextRequest("http://localhost/api/v1/voice/turn", {
    method: "POST",
    headers: { cookie: `${config.session.cookieName}=test-session`, "content-type": "multipart/form-data; boundary=x", ...headers },
    body,
    duplex: "half",
  } as ConstructorParameters<typeof NextRequest>[1]);
}

describe("POST /api/v1/voice/turn upload limit", () => {
  it("refuses a body larger than the limit even when its declared length is small", async () => {
    const response = await POST(voiceRequest(oversizedStream(3 * config.voiceTurn.maxBytes), { "content-length": "1000" }));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "AUDIO_TOO_LONG" } });
  });

  it("refuses a body larger than the limit sent with no declared length", async () => {
    const response = await POST(voiceRequest(oversizedStream(3 * config.voiceTurn.maxBytes), {}));
    expect(await response.json()).toMatchObject({ error: { code: "AUDIO_TOO_LONG" } });
  });

  it("still parses a well-formed form read through the limit (a clip just over 1 MB reaches the clip check)", async () => {
    const clip = new Uint8Array(config.voiceTurn.maxBytes + 1_000);
    clip.set([0x1a, 0x45, 0xdf, 0xa3]);
    const form = new FormData();
    form.set("audio", new Blob([clip], { type: "audio/webm" }), "clip.webm");
    form.set("clientMs", "3000");
    form.set("clientTurnId", "0b9f6b9e-7b1c-4d8a-9a51-3c2f9d3f6e01");
    const encoded = new Request("http://x", { method: "POST", body: form });
    const response = await POST(
      new NextRequest("http://localhost/api/v1/voice/turn", {
        method: "POST",
        headers: { cookie: `${config.session.cookieName}=test-session`, "content-type": encoded.headers.get("content-type")! },
        body: await encoded.arrayBuffer(),
      }),
    );
    expect(await response.json()).toMatchObject({ error: { code: "AUDIO_TOO_LONG" } });
  });

  it("refuses an honest oversized declaration before reading", async () => {
    const response = await POST(voiceRequest(oversizedStream(0), { "content-length": String(5 * config.voiceTurn.maxBytes) }));
    expect(await response.json()).toMatchObject({ error: { code: "AUDIO_TOO_LONG" } });
  });
});
