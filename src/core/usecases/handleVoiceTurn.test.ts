import { describe, expect, it } from "vitest";
import { handleVoiceTurn } from "./handleVoiceTurn";
import { clip, ScriptedStt, setupTurns } from "./testing/turnFakes";

let n = 0;
const turn = () => ({ sessionId: "s1", clientTurnId: `v-${++n}`, clip: clip() });

describe("handleVoiceTurn", () => {
  it("hears a price question, answers with the price and its audio, and records transcript, intent and timings", async () => {
    const { voice, stt, recorded } = setupTurns();
    (stt as ScriptedStt).say("आज परवल का भाव क्या है।");
    const r = await handleVoiceTurn(voice, turn());
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(r.response).toMatchObject({ transcript: "आज परवल का भाव क्या है।", screen: "price", card: { kind: "price", crop: { slug: "parwal" } } });
    expect(r.response.speech.audioUrl).toMatch(/^https:/);
    expect(recorded[0]).toMatchObject({
      input: "voice",
      transcript: "आज परवल का भाव क्या है।",
      intent: { kind: "ASK_PRICE", crop: "parwal" },
      understoodBy: "rule",
      sttVendor: "scripted",
      outcome: "price",
    });
    expect(Object.keys(recorded[0]!.timings).sort()).toEqual(["db", "parse", "stt", "total", "tts"]);
    expect(recorded[0]!.trace.map((s) => s.step)).toEqual(["audio", "transcript", "understood", "price lookup", "offer lookup", "reply template", "speech", "total"]);
  });

  it("tells the recogniser which crop names to expect", async () => {
    const { voice, stt } = setupTurns();
    (stt as ScriptedStt).say("परवल");
    await handleVoiceTurn(voice, turn());
    expect((stt as ScriptedStt).hints[0]).toEqual({ languageCode: "hi-IN", keyterms: ["परवल", "भिंडी", "आलू"] });
  });

  it("offers the crop photos after unclear speech, and says something different the second time", async () => {
    const { voice, stt, recorded } = setupTurns();
    (stt as ScriptedStt).say("उम्म वो चीज़");
    (stt as ScriptedStt).say("");
    const first = await handleVoiceTurn(voice, turn());
    const second = await handleVoiceTurn(voice, turn());
    expect(first.status === "ok" && first.response.card).toMatchObject({ kind: "choose_crop", reason: "not_understood" });
    expect(second.status === "ok" && second.response.card).toMatchObject({ kind: "choose_crop", reason: "not_understood_again" });
    expect(recorded.map((t) => t.understoodBy)).toEqual(["none", "none"]);
  });

  it("asks which crop when none was said, then answers the crop alone", async () => {
    const { voice, stt } = setupTurns();
    (stt as ScriptedStt).say("आज का भाव क्या है");
    (stt as ScriptedStt).say("आलू");
    const ask = await handleVoiceTurn(voice, turn());
    expect(ask.status === "ok" && ask.response.card).toMatchObject({ kind: "choose_crop", reason: "need_crop" });
    const answer = await handleVoiceTurn(voice, turn());
    expect(answer.status === "ok" && answer.response.card).toMatchObject({ kind: "price", crop: { slug: "aloo" } });
  });

  it("returns the stored response for a repeated clientTurnId without hearing the clip again", async () => {
    const { voice, stt, recorded } = setupTurns();
    (stt as ScriptedStt).say("परवल का भाव");
    const input = turn();
    const first = await handleVoiceTurn(voice, input);
    const again = await handleVoiceTurn(voice, input);
    expect(again).toMatchObject({ status: "ok", replayed: true });
    if (first.status === "ok" && again.status === "ok") expect(again.response).toEqual(first.response);
    expect((stt as ScriptedStt).hints).toHaveLength(1);
    expect(recorded).toHaveLength(1);
  });

  it.each(["timeout", "unavailable", "rejected"] as const)("degrades to the tap path when recognition fails (%s), recording nothing", async (kind) => {
    const { voice, stt, recorded } = setupTurns();
    (stt as ScriptedStt).failure = kind;
    expect(await handleVoiceTurn(voice, turn())).toEqual({ status: "stt_unavailable", reason: kind });
    expect(recorded).toHaveLength(0);
  });

  it("degrades to the tap path when no recogniser is configured (no key)", async () => {
    const { voice } = setupTurns({ stt: null });
    expect(await handleVoiceTurn(voice, turn())).toEqual({ status: "stt_unavailable", reason: "off" });
  });

  it("rejects an unknown session", async () => {
    const { voice } = setupTurns();
    expect(await handleVoiceTurn(voice, { ...turn(), sessionId: "nope" })).toEqual({ status: "no_session" });
  });
});
