import { describe, expect, it } from "vitest";
import type { EarlyAccessRequest } from "@/core/domain/earlyAccess";
import type { EarlyAccessInbox } from "@/core/ports/earlyAccessInbox";
import { InMemoryEarlyAccessInbox } from "./inMemoryEarlyAccessInbox";
import { earlyAccessEmail, ResendEarlyAccessInbox } from "./resendEarlyAccessInbox";

const request: EarlyAccessRequest = {
  requestId: "6f1c2a9e",
  name: "Ravi Kumar",
  contact: { kind: "email", value: "ravi@example.org" },
  role: "buyer",
  interests: ["compare", "sell"],
  message: null,
  language: "hi",
  receivedAt: "2026-11-17T06:30:00.000Z",
};

/** A stand-in for Resend: answers like the real API and, like it, sends once per Idempotency-Key. */
function fakeResend() {
  const mails: { headers: Headers; body: Record<string, unknown> }[] = [];
  const keys = new Set<string>();
  let down = false;
  const fetchFn: typeof fetch = async (_url, init) => {
    if (down) return new Response(JSON.stringify({ message: "down" }), { status: 500 });
    const headers = new Headers(init?.headers);
    if (!headers.get("user-agent")) return new Response("{}", { status: 403 });
    if (headers.get("authorization") !== "Bearer re_test_key") return new Response("{}", { status: 401 });
    const key = headers.get("idempotency-key") ?? "";
    if (!keys.has(key)) {
      keys.add(key);
      mails.push({ headers, body: JSON.parse(String(init?.body)) as Record<string, unknown> });
    }
    return new Response(JSON.stringify({ id: "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794" }), { status: 200 });
  };
  return { fetchFn, mails, setDown: (v: boolean) => (down = v) };
}

const implementations: Record<string, () => { inbox: EarlyAccessInbox; count: () => number; fail: () => void }> = {
  resend: () => {
    const server = fakeResend();
    const inbox = new ResendEarlyAccessInbox({ apiKey: "re_test_key", from: "SpeakYield <support@speakyield.tech>", to: "support@speakyield.tech", timeoutMs: 1000, fetch: server.fetchFn });
    return { inbox, count: () => server.mails.length, fail: () => server.setDown(true) };
  },
  "in-memory": () => {
    const inbox = new InMemoryEarlyAccessInbox();
    return { inbox, count: () => inbox.delivered.length, fail: () => undefined };
  },
};

describe.each(Object.entries(implementations))("EarlyAccessInbox contract: %s", (name, make) => {
  it("delivers a request once, however often it is sent", async () => {
    const t = make();
    await t.inbox.deliver(request);
    await t.inbox.deliver(request);
    expect(t.count()).toBe(1);
  });

  if (name === "resend") {
    it("throws when the vendor fails, so the page never says sent", async () => {
      const t = make();
      t.fail();
      await expect(t.inbox.deliver(request)).rejects.toThrow();
    });
  }
});

describe("the email", () => {
  it("is one readable message to the team, replying to the visitor's email", async () => {
    const server = fakeResend();
    const inbox = new ResendEarlyAccessInbox({ apiKey: "re_test_key", from: "SpeakYield <support@speakyield.tech>", to: "support@speakyield.tech", timeoutMs: 1000, fetch: server.fetchFn });
    await inbox.deliver(request);
    const body = server.mails[0]!.body;
    expect(body.to).toEqual(["support@speakyield.tech"]);
    expect(body.reply_to).toBe("ravi@example.org");
    expect(body.subject).toBe("Early access: Ravi Kumar, a buyer or FPO");
    expect(String(body.text)).toContain("Wants early access to: compare mandis, sell to buyers");
  });

  it("has no reply-to when the visitor left a phone number", () => {
    expect(earlyAccessEmail({ ...request, contact: { kind: "phone", value: "+919876543210" } }).replyTo).toBeUndefined();
  });
});
