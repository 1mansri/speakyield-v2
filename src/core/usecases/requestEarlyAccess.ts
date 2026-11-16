import {
  cleanLine,
  EARLY_ACCESS_INTERESTS,
  EARLY_ACCESS_ROLES,
  MESSAGE_MAX,
  NAME_MAX,
  parseContact,
  type EarlyAccessInterest,
  type EarlyAccessRequest,
  type EarlyAccessRole,
  type PageLanguage,
} from "../domain/earlyAccess";
import type { Clock } from "../ports/clock";
import type { EarlyAccessRepo } from "../ports/earlyAccessRepo";
import type { RateLimiter } from "../ports/rateLimiter";

export interface RequestEarlyAccessDeps {
  repo: EarlyAccessRepo;
  limiter: RateLimiter;
  clock: Clock;
  /** Requests one sender may make in an hour. */
  perSenderPerHour: number;
  /** Requests everyone together may make in an hour: a flood from many addresses stops here. */
  perHourAll: number;
  /** A person takes longer than this to fill the form; a script does not. */
  minFillMs: number;
}

export interface EarlyAccessInput {
  requestId: string;
  name: string;
  contact: string;
  role: string;
  interests: string[];
  message?: string;
  language: PageLanguage;
  /** A one-way hash of the sender's network address (never the address itself). */
  senderKey: string;
  /** The hidden field people never see; anything in it means a script filled the form. */
  trap: string;
  /** How long the form was open before it was sent. */
  fillMs: number;
}

export type EarlyAccessField = "name" | "contact" | "role";

export type EarlyAccessResult =
  | { kind: "received" }
  | { kind: "invalid"; fields: EarlyAccessField[] }
  | { kind: "too_many" }
  | { kind: "unavailable" };

const isRole = (v: string): v is EarlyAccessRole => (EARLY_ACCESS_ROLES as readonly string[]).includes(v);
const isInterest = (v: string): v is EarlyAccessInterest => (EARLY_ACCESS_INTERESTS as readonly string[]).includes(v);
const HOUR_MS = 3_600_000;
const hourStart = (d: Date) => new Date(Math.floor(d.getTime() / HOUR_MS) * HOUR_MS).toISOString();

/**
 * The landing page's early-access form (D44). Checks the request the way the page does, keeps
 * scripts out (a filled hidden field or a form sent faster than a person can type is answered as
 * received and dropped; more than `perSenderPerHour` from one sender, or `perHourAll` from everyone,
 * in the same clock hour is refused, counted atomically), and saves it.
 * The email to the team is sent later by a background job (deliverEarlyAccess), so the visitor
 * never waits on the mail service, and a mail outage loses nothing.
 */
export async function requestEarlyAccess(deps: RequestEarlyAccessDeps, input: EarlyAccessInput): Promise<EarlyAccessResult> {
  const name = cleanLine(input.name, NAME_MAX);
  const contact = parseContact(input.contact);
  const fields: EarlyAccessField[] = [];
  if (!name) fields.push("name");
  if (!contact) fields.push("contact");
  if (!isRole(input.role)) fields.push("role");
  if (!contact || !isRole(input.role) || fields.length) return { kind: "invalid", fields };

  if (input.trap.trim() || input.fillMs < deps.minFillMs) return { kind: "received" };

  const now = deps.clock.now();
  const message = cleanLine(input.message ?? "", MESSAGE_MAX);
  const request: EarlyAccessRequest = {
    requestId: input.requestId,
    name,
    contact,
    role: input.role,
    interests: [...new Set(input.interests.filter(isInterest))],
    message: message || null,
    language: input.language,
    receivedAt: now.toISOString(),
  };
  try {
    // The sender's own limit first: a request it refuses never counts toward everyone's, so one
    // sender cannot use up the shared limit and lock everyone else out.
    const window = hourStart(now);
    const [mine = 0] = await deps.limiter.hit([`early-access:${input.senderKey}`], window);
    if (mine > deps.perSenderPerHour) return { kind: "too_many" };
    const [everyone = 0] = await deps.limiter.hit(["early-access:all"], window);
    if (everyone > deps.perHourAll) return { kind: "too_many" };
    await deps.repo.save(request);
    return { kind: "received" };
  } catch {
    return { kind: "unavailable" };
  }
}
