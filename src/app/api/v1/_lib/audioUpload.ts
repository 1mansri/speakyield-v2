import type { AudioClip } from "@/core/domain/audio";

/**
 * Checks on a spoken turn's upload, before any vendor call (docs/04, docs/06): at most 1 MB and
 * 15 s, only WebM or MP4 audio, and the first bytes must say so too (a renamed file is refused).
 * Nothing is written to disk; the bytes stay in memory for the request only.
 */

export type UploadCheck =
  | { ok: true; clip: AudioClip }
  | { ok: false; code: "BAD_REQUEST" | "AUDIO_TOO_LONG" };

const ACCEPTED = ["audio/webm", "audio/mp4"] as const;

/** WebM starts with the EBML magic 1A 45 DF A3; MP4 has "ftyp" at byte 4. */
export function looksLike(type: (typeof ACCEPTED)[number], bytes: Uint8Array): boolean {
  if (type === "audio/webm") return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  return bytes.length >= 8 && String.fromCharCode(...bytes.subarray(4, 8)) === "ftyp";
}

export function checkUpload(
  input: { bytes: Uint8Array; mime: string; clientMs: number },
  limits: { maxBytes: number; maxDurationMs: number; durationGraceMs: number },
): UploadCheck {
  const base = input.mime.split(";")[0]!.trim().toLowerCase();
  const type = ACCEPTED.find((t) => t === base);
  if (!type || input.bytes.length === 0) return { ok: false, code: "BAD_REQUEST" };
  if (input.bytes.length > limits.maxBytes) return { ok: false, code: "AUDIO_TOO_LONG" };
  if (!Number.isFinite(input.clientMs) || input.clientMs <= 0) return { ok: false, code: "BAD_REQUEST" };
  if (input.clientMs > limits.maxDurationMs + limits.durationGraceMs) return { ok: false, code: "AUDIO_TOO_LONG" };
  if (!looksLike(type, input.bytes)) return { ok: false, code: "BAD_REQUEST" };
  return { ok: true, clip: { bytes: input.bytes, mime: input.mime, durationMs: Math.round(input.clientMs), sampleRateHz: null } };
}
