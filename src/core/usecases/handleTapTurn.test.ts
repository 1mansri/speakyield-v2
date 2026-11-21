import { describe, expect, it } from "vitest";
import { handleTapTurn } from "./handleTapTurn";
import { setupTurns } from "./testing/turnFakes";

const ask = { sessionId: "s1", clientTurnId: "c-1", action: "ask_price" as const, payload: { crop: "parwal" } };

describe("handleTapTurn: ask_price", () => {
  it("answers with the price card, standalone speech and its audio, and records the turn", async () => {
    const { tap, recorded } = setupTurns();
    const result = await handleTapTurn(tap, ask);
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.response).toMatchObject({ screen: "price", card: { kind: "price", market: { slug: "samastipur" }, priceDate: "2026-11-14", source: "agmarknet" } });
    expect(result.response.speech.text).toContain("समस्तीपुर मंडी में कल परवल का भाव बीस रुपये किलो");
    expect(result.response.speech.audioUrl).toBe("https://audio.test/1.aac");
    expect(result.response.nextActions).toEqual([{ label: "दूसरी फ़सल", action: "choose_crop" }]);
    expect(recorded).toHaveLength(1);
    expect(recorded[0]).toMatchObject({ input: "tap", outcome: "price", understoodBy: "none", intent: { kind: "ASK_PRICE", crop: "parwal" } });
  });

  it("remembers the crop in the session's dialogue state", async () => {
    const { tap, sessions } = setupTurns();
    await handleTapTurn(tap, ask);
    expect(sessions.get("s1")?.state).toEqual({ kind: "IDLE", lastCrop: "parwal", misses: 0 });
  });

  it("keeps the timing trace in the stored turn and out of the farmer's response", async () => {
    const { tap, recorded } = setupTurns();
    const result = await handleTapTurn(tap, ask);
    expect(result.status === "ok" && "trace" in result.response).toBe(false);
    expect(recorded[0]?.trace.map((s) => s.step)).toEqual(["tap", "price lookup", "offer lookup", "reply template", "speech", "total"]);
    expect(JSON.stringify(recorded[0]?.response)).not.toContain("price lookup");
  });

  it("asks for the freshest price as of today in India (15 Nov)", async () => {
    const { tap, lookups } = setupTurns();
    await handleTapTurn(tap, ask);
    expect(lookups).toEqual(["2026-11-15"]);
  });

  it("returns the stored response for a repeated clientTurnId and records nothing new", async () => {
    const { tap, recorded, spoken } = setupTurns();
    const first = await handleTapTurn(tap, ask);
    const again = await handleTapTurn(tap, ask);
    expect(again).toMatchObject({ status: "ok", replayed: true });
    if (first.status === "ok" && again.status === "ok") expect(again.response).toEqual(first.response);
    expect(recorded).toHaveLength(1);
    expect(spoken).toHaveLength(1);
  });

  it("says the best live buyer offer first, beside the mandi price, and traces the lookup (B2)", async () => {
    const offer = {
      id: "o1",
      buyerId: "b1",
      buyerName: "राम ट्रेडर्स",
      cropId: 1,
      pricePaisePerQtl: 240_000,
      deductions: [],
      minKg: 100,
      maxKg: 5_000,
      pickupVillageIds: [1],
      buyerCollects: false,
      createdAt: "2026-11-15T05:12:00.000Z",
      validUntil: "2026-11-15T13:00:00.000Z",
      status: "live" as const,
      setVia: "web" as const,
      setCallInteractionId: null,
    };
    const { tap, recorded } = setupTurns({ offers: { parwal: [offer] } });
    const result = await handleTapTurn(tap, ask);
    if (result.status !== "ok") throw new Error("expected ok");
    expect(result.response.speech.text.startsWith("राम ट्रेडर्स आज सुबह दस बजकर बयालीस मिनट से परवल चौबीस रुपये किलो पर ख़रीद रहे हैं.")).toBe(true);
    expect(result.response.speech.text).toContain("समस्तीपुर मंडी में कल परवल का भाव बीस रुपये किलो");
    expect(result.response.card).toMatchObject({ kind: "price", offer: { buyerName: "राम ट्रेडर्स", sourceLabelHi: "ख़रीदार का भाव" } });
    expect(recorded[0]?.trace.some((s) => s.step === "offer lookup" && s.detail?.startsWith("1 live"))).toBe(true);
  });

  it("still says the mandi price when the offers cannot be read", async () => {
    const { tap, recorded } = setupTurns();
    tap.offers.liveForVillage = async () => {
      throw new Error("offers table missing");
    };
    const result = await handleTapTurn(tap, ask);
    expect(result.status === "ok" && result.response.card).toMatchObject({ kind: "price", market: { slug: "samastipur" } });
    expect(recorded[0]?.trace.find((s) => s.step === "offer lookup")?.detail).toBe("failed or slow: mandi price only");
  });

  it("says there is no price when no real price exists", async () => {
    const { tap } = setupTurns({ quotes: { parwal: null } });
    const result = await handleTapTurn(tap, ask);
    expect(result.status === "ok" && result.response.card.kind).toBe("no_price");
  });

  it("still answers, with the card and no audio, when speech fails or is switched off", async () => {
    const failing = setupTurns({ speech: { speak: async () => Promise.reject(new Error("tts down")) } });
    const r1 = await handleTapTurn(failing.tap, ask);
    expect(r1.status === "ok" && r1.response.speech.audioUrl).toBeNull();
    expect(failing.recorded[0]?.trace.find((s) => s.step === "speech")?.detail).toContain("failed");

    const off = setupTurns({ speech: null });
    const r2 = await handleTapTurn(off.tap, ask);
    expect(r2.status === "ok" && r2.response.card.kind).toBe("price");
    expect(r2.status === "ok" && r2.response.speech.audioUrl).toBeNull();
  });

  it("rejects an unknown session without recording a turn", async () => {
    const { tap, recorded } = setupTurns();
    expect(await handleTapTurn(tap, { ...ask, sessionId: "nope" })).toEqual({ status: "no_session" });
    expect(recorded).toHaveLength(0);
  });

  it("rejects an unknown crop", async () => {
    const { tap } = setupTurns();
    expect(await handleTapTurn(tap, { ...ask, payload: { crop: "mango" } })).toEqual({ status: "unknown_crop" });
  });
});
