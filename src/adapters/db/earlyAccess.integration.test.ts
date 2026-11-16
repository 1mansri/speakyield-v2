import { describe, expect, it } from "vitest";
import { InMemoryEarlyAccessRepo } from "./inMemoryEarlyAccessRepo";
import { InMemoryEarlyAccessInbox } from "@/adapters/email/inMemoryEarlyAccessInbox";
import { parseContact, type EarlyAccessRequest } from "@/core/domain/earlyAccess";
import type { EarlyAccessInbox } from "@/core/ports/earlyAccessInbox";
import { deliverEarlyAccess } from "@/core/usecases/deliverEarlyAccess";
import { requestEarlyAccess, type EarlyAccessInput } from "@/core/usecases/requestEarlyAccess";

const clock = { now: () => new Date("2026-11-17T06:30:00Z") };
const rules = { perSenderPerHour: 3, minFillMs: 2500 };

const valid: EarlyAccessInput = {
  requestId: "req-1",
  name: "  Ravi   Kumar ",
  contact: "98765 43210",
  role: "investor",
  interests: ["call", "updates", "call", "nonsense"],
  message: "Line one\nline two",
  language: "en",
  senderKey: "sender-1",
  trap: "",
  fillMs: 20_000,
};

describe("parseContact", () => {
  it.each([
    ["9876543210", { kind: "phone", value: "+919876543210" }],
    ["+91 98765-43210", { kind: "phone", value: "+919876543210" }],
    ["09876543210", { kind: "phone", value: "+919876543210" }],
    ["someone@example.org", { kind: "email", value: "someone@example.org" }],
    ["5876543210", null],
    ["98765", null],
    ["not an address", null],
    ["", null],
  ])("reads %j", (raw, expected) => {
    expect(parseContact(raw)).toEqual(expected);
  });
});

describe("requestEarlyAccess", () => {
  it("saves a clean request: one line per field, interests known and unique", async () => {
    const repo = new InMemoryEarlyAccessRepo();
    expect(await requestEarlyAccess({ repo, clock, ...rules }, valid)).toEqual({ kind: "received" });
    expect(await repo.pending(10, 5)).toEqual([
      {
        requestId: "req-1",
        name: "Ravi Kumar",
        contact: { kind: "phone", value: "+919876543210" },
        role: "investor",
        interests: ["call", "updates"],
        message: "Line one line two",
        language: "en",
        receivedAt: "2026-11-17T06:30:00.000Z",
      },
    ]);
  });

  it("names every field that is missing or wrong, and saves nothing", async () => {
    const repo = new InMemoryEarlyAccessRepo();
    const result = await requestEarlyAccess({ repo, clock, ...rules }, { ...valid, name: " ", contact: "12", role: "boss" });
    expect(result).toEqual({ kind: "invalid", fields: ["name", "contact", "role"] });
    expect(repo.rows.size).toBe(0);
  });

  it.each([
    ["the hidden field is filled", { trap: "https://spam.example" }],
    ["the form was sent faster than a person can fill it", { fillMs: 900 }],
  ])("answers received and saves nothing when %s", async (_why, change) => {
    const repo = new InMemoryEarlyAccessRepo();
    expect(await requestEarlyAccess({ repo, clock, ...rules }, { ...valid, ...change })).toEqual({ kind: "received" });
    expect(repo.rows.size).toBe(0);
  });

  it("refuses a sender after the hourly limit, and lets others through", async () => {
    const repo = new InMemoryEarlyAccessRepo();
    for (const id of ["a", "b", "c"]) await requestEarlyAccess({ repo, clock, ...rules }, { ...valid, requestId: `req-${id}` });
    expect(await requestEarlyAccess({ repo, clock, ...rules }, { ...valid, requestId: "req-d" })).toEqual({ kind: "too_many" });
    expect(await requestEarlyAccess({ repo, clock, ...rules }, { ...valid, requestId: "req-e", senderKey: "sender-2" })).toEqual({ kind: "received" });
  });
});

class FailingInbox implements EarlyAccessInbox {
  async deliver(request: EarlyAccessRequest): Promise<void> {
    void request;
    throw new Error("vendor down");
  }
}

describe("deliverEarlyAccess", () => {
  const deps = { clock, batch: 10, maxAttempts: 3 };

  it("emails each saved request once and marks it, so the next run sends nothing", async () => {
    const repo = new InMemoryEarlyAccessRepo();
    const inbox = new InMemoryEarlyAccessInbox();
    await requestEarlyAccess({ repo, clock, ...rules }, valid);
    await requestEarlyAccess({ repo, clock, ...rules }, { ...valid, requestId: "req-2" });
    expect(await deliverEarlyAccess({ repo, inbox, ...deps })).toEqual({ sent: 2, failed: 0, skipped: false });
    expect(await deliverEarlyAccess({ repo, inbox, ...deps })).toEqual({ sent: 0, failed: 0, skipped: false });
    expect(inbox.delivered.map((r) => r.requestId)).toEqual(["req-1", "req-2"]);
  });

  it("keeps a request for the next run when the email fails, and gives up after the last attempt", async () => {
    const repo = new InMemoryEarlyAccessRepo();
    await requestEarlyAccess({ repo, clock, ...rules }, valid);
    for (let i = 0; i < 3; i++) expect(await deliverEarlyAccess({ repo, inbox: new FailingInbox(), ...deps })).toEqual({ sent: 0, failed: 1, skipped: false });
    expect(await repo.pending(10, 3)).toEqual([]);
  });

  it("leaves everything waiting when the deployment cannot send email", async () => {
    const repo = new InMemoryEarlyAccessRepo();
    await requestEarlyAccess({ repo, clock, ...rules }, valid);
    expect(await deliverEarlyAccess({ repo, inbox: null, ...deps })).toEqual({ sent: 0, failed: 0, skipped: true });
    expect(await repo.pending(10, 3)).toHaveLength(1);
  });
});
