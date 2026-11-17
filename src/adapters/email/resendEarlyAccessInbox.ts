import { z } from "zod";
import type { EarlyAccessRequest } from "@/core/domain/earlyAccess";
import type { EarlyAccessInbox } from "@/core/ports/earlyAccessInbox";

/**
 * Sends each early-access request as one plain-text email through Resend's REST API (D44).
 * Checked against resend.com/docs/api-reference/emails/send-email on 17 Nov 2026:
 * POST https://api.resend.com/emails, "Authorization: Bearer <key>", a User-Agent is required
 * (403 without one), JSON body { from, to, subject, text, reply_to, tags }, 200 → { id }.
 * "Idempotency-Key" (at most 256 characters, kept 24 h) makes a repeated request send once.
 * The sender's domain must be verified in Resend. The visitor's phone number or email is in the
 * message body only; it is never logged.
 */

export type ResendOptions = {
  apiKey: string;
  from: string;
  to: string;
  timeoutMs: number;
  baseUrl?: string;
  fetch?: typeof fetch;
};

const ROLE_EN = { farmer: "a farmer", buyer: "a buyer or FPO", investor: "an investor", partner: "a partner" } as const;
const INTEREST_EN = { call: "deals on a phone call", compare: "compare mandis", sell: "sell to buyers", buy: "buy from farms", updates: "investor updates" } as const;

const sentBody = z.object({ id: z.string() });

export function earlyAccessEmail(r: EarlyAccessRequest) {
  const lines = [
    `Name: ${r.name}`,
    `${r.contact.kind === "email" ? "Email" : "Phone"}: ${r.contact.value}`,
    `Is: ${ROLE_EN[r.role]}`,
    `Wants early access to: ${r.interests.length ? r.interests.map((i) => INTEREST_EN[i]).join(", ") : "nothing chosen"}`,
    `Message: ${r.message ?? "none"}`,
    "",
    `Page language: ${r.language === "hi" ? "Hindi" : "English"}`,
    `Received: ${r.receivedAt}`,
    `Request: ${r.requestId}`,
  ];
  return {
    subject: `Early access: ${r.name}, ${ROLE_EN[r.role]}`,
    text: lines.join("\n"),
    replyTo: r.contact.kind === "email" ? r.contact.value : undefined,
  };
}

export class ResendEarlyAccessInbox implements EarlyAccessInbox {
  private readonly fetchFn: typeof fetch;

  constructor(private readonly options: ResendOptions) {
    this.fetchFn = options.fetch ?? fetch;
  }

  async deliver(request: EarlyAccessRequest): Promise<void> {
    const mail = earlyAccessEmail(request);
    const response = await this.fetchFn(`${this.options.baseUrl ?? "https://api.resend.com"}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.options.apiKey}`,
        "Content-Type": "application/json",
        "User-Agent": "speakyield-site",
        "Idempotency-Key": `early-access-${request.requestId}`.slice(0, 256),
      },
      body: JSON.stringify({
        from: this.options.from,
        to: [this.options.to],
        subject: mail.subject,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
        tags: [{ name: "kind", value: "early_access" }],
      }),
      signal: AbortSignal.timeout(this.options.timeoutMs),
    });
    if (!response.ok) throw new Error(`resend answered ${response.status}`);
    sentBody.parse(await response.json());
  }
}
