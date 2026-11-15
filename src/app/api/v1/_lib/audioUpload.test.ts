import { describe, expect, it } from "vitest";
import { checkUpload } from "./audioUpload";

const limits = { maxBytes: 1_000_000, maxDurationMs: 15_000, durationGraceMs: 1_000 };
const webm = (size = 2_000) => {
  const b = new Uint8Array(size);
  b.set([0x1a, 0x45, 0xdf, 0xa3]);
  return b;
};
const mp4 = () => {
  const b = new Uint8Array(64);
  b.set([0, 0, 0, 0x20, ...new TextEncoder().encode("ftypisom")]);
  return b;
};

describe("checkUpload", () => {
  it("accepts WebM/Opus and MP4 clips within the limits", () => {
    expect(checkUpload({ bytes: webm(), mime: "audio/webm;codecs=opus", clientMs: 3_000 }, limits)).toMatchObject({ ok: true, clip: { mime: "audio/webm;codecs=opus", durationMs: 3_000 } });
    expect(checkUpload({ bytes: mp4(), mime: "audio/mp4", clientMs: 3_000 }, limits)).toMatchObject({ ok: true });
  });

  it.each([
    ["a clip over 1 MB", { bytes: webm(1_000_001), mime: "audio/webm", clientMs: 3_000 }, "AUDIO_TOO_LONG"],
    ["a clip over 15 s (plus the recorder's grace)", { bytes: webm(), mime: "audio/webm", clientMs: 20_000 }, "AUDIO_TOO_LONG"],
    ["another type", { bytes: webm(), mime: "audio/wav", clientMs: 3_000 }, "BAD_REQUEST"],
    ["a WebM label on other bytes", { bytes: mp4(), mime: "audio/webm", clientMs: 3_000 }, "BAD_REQUEST"],
    ["an MP4 label on other bytes", { bytes: webm(), mime: "audio/mp4", clientMs: 3_000 }, "BAD_REQUEST"],
    ["an empty clip", { bytes: new Uint8Array(), mime: "audio/webm", clientMs: 3_000 }, "BAD_REQUEST"],
    ["no duration", { bytes: webm(), mime: "audio/webm", clientMs: Number.NaN }, "BAD_REQUEST"],
  ] as const)("refuses %s", (_name, input, code) => {
    expect(checkUpload(input, limits)).toEqual({ ok: false, code });
  });
});
