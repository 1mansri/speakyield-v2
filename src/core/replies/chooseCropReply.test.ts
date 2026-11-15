import { describe, expect, it } from "vitest";
import { cropListSpoken, renderChooseCrop } from "./chooseCropReply";
import type { ChooseCropReason } from "./turnResponse";

const crops = [
  { slug: "parwal", nameHi: "परवल" },
  { slug: "bhindi", nameHi: "भिंडी" },
  { slug: "aloo", nameHi: "आलू" },
];

describe("renderChooseCrop", () => {
  it("lists the crops as data and names each one in speech, so it works with no screen", () => {
    const { speech, card } = renderChooseCrop("need_crop", crops);
    expect(card).toEqual({ kind: "choose_crop", reason: "need_crop", titleHi: "किस फ़सल का भाव?", crops });
    for (const c of crops) expect(speech).toContain(c.nameHi);
  });

  it("blames the app on a miss, never the farmer, and teaches the example question", () => {
    const { speech, card } = renderChooseCrop("not_understood", crops);
    expect(speech).toContain("मुझसे सुनने में ग़लती हुई");
    expect(speech).toContain("आज परवल का भाव क्या है?");
    expect(card.titleHi).toBe("समझ नहीं आया. फ़सल चुनिए:");
  });

  it("says something different on a second miss in a row", () => {
    expect(renderChooseCrop("not_understood_again", crops).speech).not.toBe(renderChooseCrop("not_understood", crops).speech);
  });

  it("says plainly what this version cannot do yet", () => {
    expect(renderChooseCrop("not_yet", crops).speech).toContain("अभी मैं सिर्फ़ मंडी का भाव बता सकती हूँ");
  });

  it.each<ChooseCropReason>(["need_crop", "not_understood", "not_understood_again", "not_yet", "help"])("%s has a title and digit-free speech", (reason) => {
    const r = renderChooseCrop(reason, crops);
    expect(r.card.titleHi.length).toBeGreaterThan(0);
    expect(r.speech).not.toMatch(/\d/);
  });
});

describe("cropListSpoken", () => {
  it.each([
    [[], ""],
    [[crops[0]!], "परवल"],
    [crops, "परवल, भिंडी या आलू"],
  ])("%j → %s", (list, spoken) => {
    expect(cropListSpoken(list)).toBe(spoken);
  });
});
