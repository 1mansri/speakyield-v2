import { describe, expect, it } from "vitest";
import { withinOneEdit } from "./lexicon";
import { normalise, tokens } from "./normalise";
import { parseQuantity } from "./quantity";

describe("normalise", () => {
  it.each([
    ["आज परवल का भाव क्या है।", "आज परवल का भाव क्या है"],
    ["कहाँ ज़्यादा?", "कहां ज्यादा"],
    ["  दाम,  बताओ!! ", "दाम बताओ"],
    ["२१ रुपये", "21 रुपये"],
    ["2.5 क्विंटल.", "2.5 क्विंटल"],
    ["Parwal RATE", "parwal rate"],
  ])("%j → %j", (input, out) => {
    expect(normalise(input)).toBe(out);
  });
});

const q = (s: string) => parseQuantity(tokens(normalise(s)));

describe("parseQuantity: Hindi numbers and units", () => {
  it.each([
    ["5 क्विंटल", { value: 5, unit: "quintal", kg: 500 }],
    ["पाँच क्विंटल", { value: 5, unit: "quintal", kg: 500 }],
    ["पांच कुंतल", { value: 5, unit: "quintal", kg: 500 }],
    ["डेढ़ क्विंटल", { value: 1.5, unit: "quintal", kg: 150 }],
    ["ढाई क्विंटल", { value: 2.5, unit: "quintal", kg: 250 }],
    ["साढ़े तीन क्विंटल", { value: 3.5, unit: "quintal", kg: 350 }],
    ["सवा दो क्विंटल", { value: 2.25, unit: "quintal", kg: 225 }],
    ["पौने चार क्विंटल", { value: 3.75, unit: "quintal", kg: 375 }],
    ["पचास किलो", { value: 50, unit: "kg", kg: 50 }],
    ["ढाई सौ किलो", { value: 250, unit: "kg", kg: 250 }],
    ["डेढ़ हज़ार किलो", { value: 1500, unit: "kg", kg: 1500 }],
    ["सौ किलो", { value: 100, unit: "kg", kg: 100 }],
    ["दो सौ पचास किलो", { value: 250, unit: "kg", kg: 250 }],
    ["दो हज़ार तीन सौ पचास किलो", { value: 2350, unit: "kg", kg: 2350 }],
    ["निन्यानबे किलो", { value: 99, unit: "kg", kg: 99 }],
    ["2.5 क्विंटल", { value: 2.5, unit: "quintal", kg: 250 }],
    ["300 केजी", { value: 300, unit: "kg", kg: 300 }],
    ["40", { value: 40, unit: null, kg: 40 }],
    ["तीन मन", { value: 3, unit: "man", kg: null }],
    ["दो बोरा", { value: 2, unit: "bora", kg: null }],
  ])("%j → %o", (text, expected) => {
    expect(q(text)).toEqual(expected);
  });

  it.each(["भाव बता दो", "एक बार और", "आज परवल का भाव", ""])("finds no quantity in %j", (text) => {
    expect(q(text)).toBeNull();
  });
});

describe("withinOneEdit (code points)", () => {
  it.each([
    ["परवल", "परवर", true],
    ["परवल", "परवल", true],
    ["भिंडी", "भिंडि", true],
    ["फूलगोभी", "फुलगोभी", true],
    ["परवल", "पटवर", false],
    ["आलू", "आलूआलू", false],
  ] as const)("%s ~ %s: %s", (a, b, expected) => {
    expect(withinOneEdit(a, b)).toBe(expected);
  });
});
