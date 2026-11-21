import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseIndianMobile } from "@/core/domain/phone";
import { CallNotPlacedError, type CallPlacer } from "@/core/ports/callPlacer";
import { FakeCallPlacer } from "./fakeCallPlacer";
import { SarvamCallPlacer } from "./sarvamCallPlacer";
import { outboundKey, outboundKeyMatches, parseInboundReport, parseOutboundReport, verifySarvamSignature } from "./sarvamWebhook";

const phone = parseIndianMobile("9876543210")!;
const ids = { orgId: "org", workspaceId: "ws", appId: "app", appVersion: 3, connectionId: "conn", agentPhoneNumber: "+918000000000" };

function sarvam(reply: () => Response) {
  const sent: { url: string; init: RequestInit }[] = [];
  const placer = new SarvamCallPlacer({
    apiKey: "key-1",
    baseUrl: "https://apps.example",
    ids,
    webhook: (vars) => ({ url: "https://site.example/hook", metadata: { confirmation_id: vars.confirmation_id ?? "" } }),
    timeoutMs: 1_000,
    fetch: async (url, init) => {
      sent.push({ url: String(url), init: init! });
      return reply();
    },
  });
  return { placer, sent };
}

describe.each<[string, () => { placer: CallPlacer; fail: () => void }]>([
  ["fake", () => {
    const f = new FakeCallPlacer();
    return { placer: f, fail: () => (f.fail = true) };
  }],
  ["sarvam", () => {
    let ok = true;
    const { placer } = sarvam(() => (ok ? Response.json({ attempt_id: "attempt-1" }) : new Response("busy", { status: 429 })));
    return { placer, fail: () => (ok = false) };
  }],
])("CallPlacer contract: %s", (_name, make) => {
  it("returns the vendor's attempt id, and a CallNotPlacedError when the call cannot be placed", async () => {
    const { placer, fail } = make();
    expect(await placer.placeCall(phone, "confirm_phone", { confirmation_id: "c1" })).toEqual({ attemptId: "attempt-1" });
    fail();
    await expect(placer.placeCall(phone, "confirm_phone", { confirmation_id: "c1" })).rejects.toBeInstanceOf(CallNotPlacedError);
  });
});

describe("SarvamCallPlacer request", () => {
  it("sends the documented outbound body with the Voice Agents key", async () => {
    const { placer, sent } = sarvam(() => Response.json({ attempt_id: "a" }));
    await placer.placeCall(phone, "confirm_phone", { confirmation_id: "c1" });
    expect(sent[0]!.url).toBe("https://apps.example/api/outbounds/v1/orgs/org/workspaces/ws/outbounds");
    expect(sent[0]!.init.headers).toMatchObject({ "X-API-Key": "key-1" });
    expect(JSON.parse(String(sent[0]!.init.body))).toEqual({
      app_config: {
        app_id: "app",
        app_version: 3,
        connection_config: { connection_id: "conn", agent_phone_number: "+918000000000" },
        agent_variables: { confirmation_id: "c1", purpose: "confirm_phone" },
        app_type: "agent",
        app_overrides: { initial_language_name: "Hindi" },
      },
      user_config: { user_phone_number: "+919876543210" },
      webhook_config: { url: "https://site.example/hook", metadata: { confirmation_id: "c1" } },
    });
  });
});

describe("Sarvam webhooks", () => {
  const secret = "whsec_test";
  const body = Buffer.from(JSON.stringify({ interaction_id: "i-1" }));
  const ts = "1795000000";
  const sign = (t: string, b: Buffer) => `sha256=${createHmac("sha256", secret).update(Buffer.concat([Buffer.from(`${t}.`), b])).digest("hex")}`;

  it("accepts the documented signature and refuses a changed body, an old timestamp or no header", () => {
    const nowMs = Number(ts) * 1000 + 10_000;
    expect(verifySarvamSignature({ rawBody: body, signature: sign(ts, body), timestamp: ts, secret, nowMs })).toBe(true);
    expect(verifySarvamSignature({ rawBody: Buffer.from("{}"), signature: sign(ts, body), timestamp: ts, secret, nowMs })).toBe(false);
    expect(verifySarvamSignature({ rawBody: body, signature: sign(ts, body), timestamp: ts, secret, nowMs: nowMs + 600_000 })).toBe(false);
    expect(verifySarvamSignature({ rawBody: body, signature: null, timestamp: ts, secret, nowMs })).toBe(false);
  });

  it("reads an inbound report: Hindi text when given, the caller in one form, the check marked unreadable for English only", () => {
    const report = parseInboundReport(
      {
        interaction_id: "i-1",
        user_phone_number: "+919876543210",
        start_datetime: "2026-11-21T06:00:00Z",
        duration: 61.4,
        interaction_transcript: [
          { role: "agent", en_text: "Potato is 24 rupees", indic_text: "आलू चौबीस रुपये" },
          { role: "user", en_text: "okay" },
        ],
      },
      "2026-11-21T06:05:00.000Z",
    );
    expect(report).toEqual({
      interactionId: "i-1",
      direction: "inbound",
      caller: "+919876543210",
      startedAt: "2026-11-21T06:00:00.000Z",
      durationS: 61,
      transcript: [
        { role: "agent", text: "आलू चौबीस रुपये", hindi: true },
        { role: "user", text: "okay", hindi: false },
      ],
      outbound: null,
    });
    expect(parseInboundReport({ nothing: true }, "2026-11-21T06:05:00.000Z")).toBeNull();
  });

  it("reads an outbound result with our metadata key, and checks the key", () => {
    const parsed = parseOutboundReport(
      { attempt_id: "a-1", status: "no_answer", interaction_id: null, duration: 0, webhook_config: { metadata: { confirmation_id: "c1", key: outboundKey("tok", "c1") } } },
      "2026-11-21T06:05:00.000Z",
    );
    expect(parsed?.report).toMatchObject({ interactionId: "attempt:a-1", direction: "outbound", outbound: { attemptId: "a-1", connected: false } });
    expect(outboundKeyMatches("tok", "c1", parsed!.key!)).toBe(true);
    expect(outboundKeyMatches("tok", "c2", parsed!.key!)).toBe(false);
  });
});
