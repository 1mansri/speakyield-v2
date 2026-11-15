/**
 * What this phone remembers, in local storage only (docs/03 "Device memory"): no account, nothing
 * personal on screen. Phones are shared, so these only shorten the path. Every read and write
 * survives blocked storage (private mode): the app then behaves as on a first visit.
 */
export interface DeviceMemory {
  storySeen: boolean;
  firstPriceHeard: boolean;
  firstVoiceDone: boolean;
  /** The microphone worked here once; used where the browser cannot report its permission. */
  micGranted: boolean;
  village: string | null;
}

const KEY = "sy_memory";
/** Phase 0 key: set once a session exists on this phone (sessions.is_first_visit, D36). */
export const SEEN_KEY = "sy_seen";

const EMPTY: DeviceMemory = { storySeen: false, firstPriceHeard: false, firstVoiceDone: false, micGranted: false, village: null };

export function readMemory(): DeviceMemory {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<DeviceMemory>;
    return {
      storySeen: parsed.storySeen === true,
      firstPriceHeard: parsed.firstPriceHeard === true,
      firstVoiceDone: parsed.firstVoiceDone === true,
      micGranted: parsed.micGranted === true,
      village: typeof parsed.village === "string" && /^[a-z0-9-]{1,40}$/.test(parsed.village) ? parsed.village : null,
    };
  } catch {
    return { ...EMPTY };
  }
}

export function remember(patch: Partial<DeviceMemory>): DeviceMemory {
  const next = { ...readMemory(), ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the visit still works; the phone just forgets.
  }
  return next;
}

export function seenBefore(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markSeen(): void {
  try {
    window.localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // As above.
  }
}

/** The village from the link (`/app?v=malti`), else the one this phone remembers (docs/03 step 1). */
export function villageFromLink(): string | null {
  const v = new URLSearchParams(window.location.search).get("v");
  return v && /^[a-z0-9-]{1,40}$/.test(v) ? v : null;
}
