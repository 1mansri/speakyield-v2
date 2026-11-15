import { describe, expect, it } from "vitest";
import { readBoundedBody } from "./boundedBody";

/** A stream that hands out `chunks` one by one and records whether the reader gave up on it. */
function streamOf(chunks: Uint8Array[]) {
  const state = { pulled: 0, cancelled: false };
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = chunks[state.pulled];
      state.pulled += 1;
      if (next) controller.enqueue(next);
      else controller.close();
    },
    cancel() {
      state.cancelled = true;
    },
  });
  return { stream, state };
}

const kb = (n: number) => new Uint8Array(n * 1024).fill(7);

describe("readBoundedBody", () => {
  it("returns every byte of a body within the limit", async () => {
    const { stream } = streamOf([kb(2), kb(3)]);
    const result = await readBoundedBody(stream, 5 * 1024);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.bytes.byteLength).toBe(5 * 1024);
  });

  it("stops reading and cancels the stream as soon as the limit is passed", async () => {
    const { stream, state } = streamOf([kb(4), kb(4), kb(4), kb(4)]);
    expect(await readBoundedBody(stream, 6 * 1024)).toEqual({ ok: false, reason: "too_large" });
    expect(state.pulled).toBe(2);
    expect(state.cancelled).toBe(true);
  });

  it("treats a missing body as empty", async () => {
    expect(await readBoundedBody(null, 10)).toEqual({ ok: true, bytes: new Uint8Array() });
  });

  it("reports a stream that fails mid-way as unreadable", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(kb(1));
        controller.error(new Error("connection reset"));
      },
    });
    expect(await readBoundedBody(stream, 10 * 1024)).toEqual({ ok: false, reason: "unreadable" });
  });
});
