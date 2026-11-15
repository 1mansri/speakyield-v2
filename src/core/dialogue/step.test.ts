import { describe, expect, it } from "vitest";
import type { Intent } from "../understanding/intent";
import { INITIAL_STATE, parseState, type DialogueState } from "./state";
import { step, type StepResult } from "./step";

const IDLE: DialogueState = INITIAL_STATE;
const IDLE_PARWAL: DialogueState = { kind: "IDLE", lastCrop: "parwal", misses: 0 };
const NEED_CROP: DialogueState = { kind: "NEED_CROP", for: "ASK_PRICE", misses: 0 };

const CASES: [name: string, from: DialogueState, intent: Intent, to: StepResult][] = [
  ["a price question with a crop shows that price and remembers the crop", IDLE, { kind: "ASK_PRICE", crop: "parwal" }, { state: IDLE_PARWAL, effects: [{ kind: "ShowPrice", crop: "parwal" }] }],
  ["a price question without a crop asks which crop", IDLE, { kind: "ASK_PRICE" }, { state: NEED_CROP, effects: [{ kind: "OfferCropChoices", reason: "need_crop" }] }],
  ["while waiting for a crop, the crop alone answers", NEED_CROP, { kind: "ASK_PRICE", crop: "aloo" }, { state: { kind: "IDLE", lastCrop: "aloo", misses: 0 }, effects: [{ kind: "ShowPrice", crop: "aloo" }] }],
  ["a new crop replaces the remembered one", IDLE_PARWAL, { kind: "ASK_PRICE", crop: "bhindi" }, { state: { kind: "IDLE", lastCrop: "bhindi", misses: 0 }, effects: [{ kind: "ShowPrice", crop: "bhindi" }] }],
  ["the first miss blames the app and offers the crops", IDLE, { kind: "UNKNOWN" }, { state: { kind: "IDLE", misses: 1 }, effects: [{ kind: "OfferCropChoices", reason: "not_understood" }] }],
  ["a second miss in a row gets a different message, never the same prompt twice", { kind: "IDLE", misses: 1 }, { kind: "UNKNOWN" }, { state: { kind: "IDLE", misses: 2 }, effects: [{ kind: "OfferCropChoices", reason: "not_understood_again" }] }],
  ["a miss while waiting for a crop keeps waiting", NEED_CROP, { kind: "UNKNOWN" }, { state: { ...NEED_CROP, misses: 1 }, effects: [{ kind: "OfferCropChoices", reason: "not_understood" }] }],
  ["an understood turn resets the miss count", { kind: "IDLE", misses: 2 }, { kind: "ASK_PRICE", crop: "kheera" }, { state: { kind: "IDLE", lastCrop: "kheera", misses: 0 }, effects: [{ kind: "ShowPrice", crop: "kheera" }] }],
  ["help offers the crops with an explanation", IDLE_PARWAL, { kind: "HELP" }, { state: IDLE_PARWAL, effects: [{ kind: "OfferCropChoices", reason: "help" }] }],
  ["where-to-sell is not built yet: say so and offer the crops", IDLE, { kind: "WHERE_TO_SELL", crop: "parwal" }, { state: IDLE, effects: [{ kind: "OfferCropChoices", reason: "not_yet" }] }],
  ["selling is not built yet: say so and offer the crops", IDLE_PARWAL, { kind: "SELL" }, { state: IDLE_PARWAL, effects: [{ kind: "OfferCropChoices", reason: "not_yet" }] }],
  ["a lone yes before any question is a miss", IDLE, { kind: "YES" }, { state: { kind: "IDLE", misses: 1 }, effects: [{ kind: "OfferCropChoices", reason: "not_understood" }] }],
  ["a lone no before any question is a miss", IDLE, { kind: "NO" }, { state: { kind: "IDLE", misses: 1 }, effects: [{ kind: "OfferCropChoices", reason: "not_understood" }] }],
];

describe("dialogue step", () => {
  it.each(CASES)("%s", (_name, from, intent, to) => {
    expect(step(from, intent)).toEqual(to);
  });
});

describe("parseState", () => {
  it.each([
    [undefined, IDLE],
    [{}, IDLE],
    ["IDLE", IDLE],
    [{ kind: "IDLE", lastCrop: "parwal", misses: 0 }, IDLE_PARWAL],
    [{ kind: "NEED_CROP", for: "ASK_PRICE", misses: 1 }, { ...NEED_CROP, misses: 1 }],
    [{ kind: "NEED_CROP", for: "SELL" }, IDLE],
    [{ kind: "IDLE", misses: -3, lastCrop: 7 }, IDLE],
    [{ kind: "POSTED" }, IDLE],
  ])("%j → %j", (stored, expected) => {
    expect(parseState(stored)).toEqual(expected);
  });
});
