import { describe, expect, it } from "vitest";
import { InMemoryEarlyAccessRepo } from "./inMemoryEarlyAccessRepo";
import { InMemoryRateLimiter } from "./inMemoryRateLimiter";
import { InMemoryEarlyAccessInbox } from "@/adapters/email/inMemoryEarlyAccessInbox";
import { parseContact, type EarlyAccessRequest } from "@/core/domain/earlyAccess";
import type { EarlyAccessInbox } from "@/core/ports/earlyAccessInbox";
import { deliverEarlyAccess } from "@/core/usecases/deliverEarlyAccess";
import { requestEarlyAccess, type EarlyAccessInput } from "@/core/usecases/requestEarlyAccess";

const clock = { now: () => new Date("2026-11-17T06:30:00Z") };
const rules = { perSenderPerHour: 3, perHourAll: 4, minFillMs: 2500 };
const fresh = () => ({ repo: new InMemoryEarlyAccessRepo(), limiter: new InMemoryRateLimiter(), clock, ...rules });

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
    const deps = fresh();
    expect(await requestEarlyAccess(deps, valid)).toEqual({ kind: "received" });
    expect(await deps.repo.pending(10, 5)).toEqual([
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
    const deps = fresh();
    const result = await requestEarlyAccess(deps, { ...valid, name: " ", contact: "12", role: "boss" });
    expect(result).toEqual({ kind: "invalid", fields: ["name", "contact", "role"] });
    expect(deps.repo.rows.size).toBe(0);
  });

  it.each([
    ["the hidden field is filled", { trap: "https://spam.example" }],
    ["the form was sent faster than a person can fill it", { fillMs: 900 }],
  ])("answers received and saves nothing when %s", async (_why, change) => {
    const deps = fresh();
    expect(await requestEarlyAccess(deps, { ...valid, ...change })).toEqual({ kind: "received" });
    expect(deps.repo.rows.size).toBe(0);
  });

  it("refuses a sender after the hourly limit, and lets others through", async () => {
    const deps = { ...fresh(), perHourAll: 100 };
    for (const id of ["a", "b", "c"]) await requestEarlyAccess(deps, { ...valid, requestId: `req-${id}` });
    expect(await requestEarlyAccess(deps, { ...valid, requestId: "req-d" })).toEqual({ kind: "too_many" });
    expect(await requestEarlyAccess(deps, { ...valid, requestId: "req-e", senderKey: "sender-2" })).toEqual({ kind: "received" });
    expect(deps.repo.rows.size).toBe(4);
  });

  it("refuses everyone after the limit for all senders together, so many addresses cannot flood it", async () => {
    const deps = fresh();
    for (const s of ["s1", "s2", "s3", "s4"]) expect(await requestEarlyAccess(deps, { ...valid, requestId: `req-${s}`, senderKey: s })).toEqual({ kind: "received" });
    expect(await requestEarlyAccess(deps, { ...valid, requestId: "req-s5", senderKey: "s5" })).toEqual({ kind: "too_many" });
    expect(deps.repo.rows.size).toBe(4);
  });

  it("does not let one sender's refused requests use up everyone's limit", async () => {
    const deps = fresh();
    for (let i = 0; i < 20; i++) await requestEarlyAccess(deps, { ...valid, requestId: `req-spam-${i}`, senderKey: "spammer" });
    expect(await requestEarlyAccess(deps, { ...valid, requestId: "req-honest", senderKey: "honest" })).toEqual({ kind: "received" });
  });

  it("counts requests that arrive at the same moment exactly: never more than the limit get through", async () => {
    const deps = { ...fresh(), perHourAll: 100 };
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => requestEarlyAccess(deps, { ...valid, requestId: `req-race-${i}` })));
    expect(results.filter((r) => r.kind === "received")).toHaveLength(3);
    expect(deps.repo.rows.size).toBe(3);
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
    const { repo, limiter } = fresh();
    const inbox = new InMemoryEarlyAccessInbox();
    await requestEarlyAccess({ repo, limiter, clock, ...rules }, valid);
    await requestEarlyAccess({ repo, limiter, clock, ...rules }, { ...valid, requestId: "req-2" });
    expect(await deliverEarlyAccess({ repo, inbox, ...deps })).toEqual({ sent: 2, failed: 0, skipped: false });
    expect(await deliverEarlyAccess({ repo, inbox, ...deps })).toEqual({ sent: 0, failed: 0, skipped: false });
    expect(inbox.delivered.map((r) => r.requestId)).toEqual(["req-1", "req-2"]);
  });

  it("keeps a request for the next run when the email fails, and gives up after the last attempt", async () => {
    const { repo, limiter } = fresh();
    await requestEarlyAccess({ repo, limiter, clock, ...rules }, valid);
    for (let i = 0; i < 3; i++) expect(await deliverEarlyAccess({ repo, inbox: new FailingInbox(), ...deps })).toEqual({ sent: 0, failed: 1, skipped: false });
    expect(await repo.pending(10, 3)).toEqual([]);
  });

  it("leaves everything waiting when the deployment cannot send email", async () => {
    const { repo, limiter } = fresh();
    await requestEarlyAccess({ repo, limiter, clock, ...rules }, valid);
    expect(await deliverEarlyAccess({ repo, inbox: null, ...deps })).toEqual({ sent: 0, failed: 0, skipped: true });
    expect(await repo.pending(10, 3)).toHaveLength(1);
  });
});
