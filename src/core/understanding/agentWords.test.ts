import { describe, expect, it } from "vitest";
import { prepareLexicon } from "./lexicon";
import { numbersIn, unbackedNumbers } from "./numbersSaid";
import { parsePriceChange, parseValidity } from "./priceChange";
import { answerOf, confirmationAnswerOf } from "./rules";
import { matchCrops, matchVillage } from "./village";

describe("parsePriceChange: a buyer's spoken change, in their own words", () => {
  it.each([
    ["आलू पचास रुपये बढ़ाओ", { kind: "up", paise: 5_000, unit: null }],
    ["पचास बढ़ा दो", { kind: "up", paise: 5_000, unit: null }],
    ["बीस रुपये कम करो", { kind: "down", paise: 2_000, unit: null }],
    ["दस रुपया घटा दीजिए", { kind: "down", paise: 1_000, unit: null }],
    ["भाव चौबीस सौ रुपये कर दो", { kind: "set", paise: 240_000, unit: null }],
    ["दो हज़ार चार सौ पचास रुपये क्विंटल कर दो", { kind: "set", paise: 245_000, unit: "quintal" }],
    ["चौबीस रुपये पचास पैसे किलो", { kind: "set", paise: 2_450, unit: "kg" }],
    ["पचास पैसे बढ़ाओ", { kind: "up", paise: 50, unit: null }],
    ["₹2,450 कर दो", { kind: "set", paise: 245_000, unit: null }],
    ["2450", { kind: "set", paise: 245_000, unit: null }],
    ["भाव चौबीस सौ कर दो", { kind: "set", paise: 240_000, unit: null }],
    ["पच्चीस सौ रख दीजिए", { kind: "set", paise: 250_000, unit: null }],
  ])("%s", (said, expected) => {
    expect(parsePriceChange(said)).toEqual(expected);
  });

  it.each([["भाव बता दो"], ["बढ़ाओ"], ["कुछ बढ़ाओ कुछ घटाओ पचास रुपये"], [""]])("no amount it can act on: %s", (said) => {
    expect(parsePriceChange(said)).toBeNull();
  });
});

describe("answerOf", () => {
  it.each([
    ["हाँ", "yes"],
    ["हाँ जी, सही है", "yes"],
    ["ठीक है कर दीजिए", "yes"],
    ["नहीं", "no"],
    ["नहीं, गलत है", "no"],
    ["जी", "yes"],
    ["जी नहीं", "no"],
    ["नहीं जी", "no"],
    ["हाँ नहीं", "no"],
    ["रहने दीजिए, ठीक है", "no"],
    ["जी, कितना बताया आपने?", null],
    ["हाँ ठीक है पर पहले यह बताइए कि कब तक चलेगा", null],
    ["आलू", null],
  ])("%s → %s", (said, answer) => {
    expect(answerOf(said)).toBe(answer);
  });
});

describe("confirmationAnswerOf: a number's confirmation asks again on a mixed reply", () => {
  it.each([
    ["हाँ, मैंने डाला था", "yes"],
    ["जी हाँ", "yes"],
    ["नहीं, मैंने नहीं डाला", "no"],
    ["जी नहीं", "no"],
    ["ना", "no"],
    ["जी हाँ, मैंने नहीं किया था", null],
    ["हाँ नहीं", null],
    ["कौन बोल रहा है?", null],
  ])("%s → %s", (said, answer) => {
    expect(confirmationAnswerOf(said)).toBe(answer);
  });
});

describe("matchVillage and matchCrops", () => {
  const villages = [
    { id: 1, nameHi: "मालती", slug: "malti" },
    { id: 2, nameHi: "मोहनपुर", slug: "mohanpur" },
    { id: 3, nameHi: "जितवारपुर चौथ", slug: "jitwarpur-chauth" },
  ];
  it("finds a village said in a sentence, with one recogniser slip", () => {
    expect(matchVillage("मैं मालती गाँव से हूँ", villages)).toBe(1);
    expect(matchVillage("मोहनपूर", villages)).toBe(2);
    expect(matchVillage("पटना", villages)).toBeNull();
  });

  it("finds a village written in Latin letters, by its slug", () => {
    expect(matchVillage("malti", villages)).toBe(1);
    expect(matchVillage("Malti se bol raha hoon", villages)).toBe(1);
    expect(matchVillage("jitwarpur chauth", villages)).toBe(3);
  });

  it("finds every crop named, once each, in order", () => {
    const lexicon = prepareLexicon([
      { cropSlug: "aloo", alias: "आलू" },
      { cropSlug: "parwal", alias: "परवल" },
      { cropSlug: "phool-gobhi", alias: "फूल गोभी" },
    ]);
    expect(matchCrops("आलू, फूल गोभी और फिर आलू, परवल", lexicon)).toEqual(["aloo", "phool-gobhi", "parwal"]);
    expect(matchCrops("कुछ नहीं", lexicon)).toEqual([]);
  });
});

describe("numbersIn and unbackedNumbers: the transcript number check", () => {
  it.each([
    ["आलू ₹2,450 क्विंटल", [2_450]],
    ["दो हज़ार चार सौ पचास रुपये", [2_450]],
    ["चौबीस रुपये पचास पैसे", [24, 24.5, 50]],
    ["सुबह 10:42 बजे", [10, 42]],
    ["भाव बता दो, एक बार", []],
    ["24.5 रुपये", [24.5]],
  ])("%s", (text, numbers) => {
    expect(numbersIn(text)).toEqual(numbers);
  });

  it("flags only numbers the tool replies did not hold, words and digits alike", () => {
    const tools = ["आलू चौबीस रुपये पचास पैसे किलो पर, रात आठ बजे तक."];
    expect(unbackedNumbers(["आलू ₹24.50 किलो, आठ बजे तक", "यानी पच्चीस रुपये"], tools)).toEqual([{ value: 25, line: "यानी पच्चीस रुपये" }]);
  });
});

describe("parseValidity", () => {
  it.each([
    ["आधा घंटा", "30m"],
    ["दो घंटे के लिए", "2h"],
    ["आज रात तक", "today"],
    ["पचास रुपये बढ़ाओ", null],
  ])("%s → %s", (said, v) => {
    expect(parseValidity(said)).toBe(v);
  });
});
