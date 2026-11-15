/**
 * Audio is described, not assumed (docs/02 "Built for the phone-call channel"): a web clip is
 * WebM/Opus or MP4 at whatever rate the browser chose; a phone call will be 8 kHz. Nothing in core
 * depends on the format.
 */
export interface AudioClip {
  bytes: Uint8Array;
  /** The real container/codec as recorded, e.g. "audio/webm;codecs=opus". */
  mime: string;
  /** As measured by the sender. */
  durationMs: number;
  /** Null when the sender does not know it (a browser MediaRecorder clip). */
  sampleRateHz: number | null;
}

/** Synthesised speech, ready to store. */
export interface AudioAsset {
  bytes: Uint8Array;
  mime: string;
  /** File extension for the stored object, e.g. "aac". */
  extension: string;
}
