import type { TurnResponse } from "@/core/replies/turnResponse";
import type { Clip } from "./audio/useRecorder";
import { markSeen, readMemory, remember, seenBefore, villageFromLink } from "./memory";

/**
 * Talks to /api/v1 for the farmer screens (docs/12 §5.6 "fail soft"): every request has a timeout;
 * a failed request is retried once with the same clientTurnId (the server answers a repeat with the
 * stored response); SESSION_REQUIRED starts a new session and repeats. Every failure comes back as
 * an error code the screens turn into the tap path, never a dead end.
 */

export type TurnError = { code: string; messageHi: string };
export type TurnOutcome = { ok: true; response: TurnResponse } | { ok: false; error: TurnError };

const NETWORK: TurnError = { code: "NETWORK", messageHi: "नेटवर्क नहीं मिल रहा. थोड़ी देर में फिर दबाइए." };
const TAP_TIMEOUT_MS = 12_000;
const VOICE_TIMEOUT_MS = 25_000;

type ApiError = { error: TurnError };
const isApiError = (b: unknown): b is ApiError => typeof b === "object" && b !== null && "error" in b;

let session: Promise<boolean> | null = null;

/** Made on the phone for each turn; getRandomValues also works over plain HTTP (the Docker image on a LAN). */
export function newTurnId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function startSession(): Promise<boolean> {
  const link = villageFromLink();
  const village = link ?? readMemory().village;
  if (link) remember({ village: link });
  try {
    const r = await fetch("/api/v1/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...(village ? { villageSlug: village } : {}), firstVisit: !seenBefore() }),
      credentials: "same-origin",
      signal: AbortSignal.timeout(TAP_TIMEOUT_MS),
    });
    if (!r.ok) return false;
    markSeen();
    return true;
  } catch {
    return false;
  }
}

/** A returning phone already has its cookie: a session is started only on a first visit (D36). */
export function ensureSession(): Promise<boolean> {
  if (!session) session = seenBefore() ? Promise.resolve(true) : startSession();
  return session;
}

async function send(make: () => Promise<Response>): Promise<TurnOutcome> {
  await ensureSession();
  const once = async (): Promise<TurnOutcome | "retry"> => {
    let r: Response;
    try {
      r = await make();
    } catch {
      return "retry";
    }
    const body: unknown = await r.json().catch(() => null);
    if (isApiError(body)) return { ok: false, error: body.error };
    if (!r.ok || body === null) return "retry";
    return { ok: true, response: body as TurnResponse };
  };

  let result = await once();
  if (result === "retry") result = await once();
  if (result === "retry") return { ok: false, error: NETWORK };
  if (!result.ok && result.error.code === "SESSION_REQUIRED") {
    session = startSession();
    if (!(await session)) return { ok: false, error: NETWORK };
    const again = await once();
    return again === "retry" ? { ok: false, error: NETWORK } : again;
  }
  return result;
}

export function askPrice(crop: string): Promise<TurnOutcome> {
  const clientTurnId = newTurnId();
  return send(() =>
    fetch("/api/v1/tap/turn", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ clientTurnId, action: "ask_price", payload: { crop } }),
      credentials: "same-origin",
      signal: AbortSignal.timeout(TAP_TIMEOUT_MS),
    }),
  );
}

export function sendVoice(clip: Clip): Promise<TurnOutcome> {
  const clientTurnId = newTurnId();
  return send(() => {
    const form = new FormData();
    form.append("audio", clip.blob, clip.mime.startsWith("audio/mp4") ? "clip.m4a" : "clip.webm");
    form.append("clientMs", String(clip.durationMs));
    form.append("clientTurnId", clientTurnId);
    return fetch("/api/v1/voice/turn", { method: "POST", body: form, credentials: "same-origin", signal: AbortSignal.timeout(VOICE_TIMEOUT_MS) });
  });
}
