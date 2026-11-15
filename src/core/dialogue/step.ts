import type { Intent, IntentKind } from "../understanding/intent";
import type { Effect } from "./effects";
import type { DialogueState } from "./state";

/**
 * The dialogue as a pure function: (state, intent) → (state, effects) (docs/05 §4).
 * Each intent has a handler in `handlers`; a new intent is a new entry, not a new `case`.
 * Intents with no handler yet (where to sell, sell, yes/no, repeat: Phases 2–3) say plainly that
 * only prices are available and offer the crops; nothing is guessed.
 */

export interface StepResult {
  state: DialogueState;
  effects: Effect[];
}

type Handler<K extends IntentKind> = (state: DialogueState, intent: Extract<Intent, { kind: K }>) => StepResult;

const idle = (state: DialogueState, lastCrop?: string): DialogueState => {
  const crop = lastCrop ?? state.lastCrop;
  return crop ? { kind: "IDLE", lastCrop: crop, misses: 0 } : { kind: "IDLE", misses: 0 };
};

const keep = (state: DialogueState, misses: number): DialogueState => ({ ...state, misses });

const miss = (state: DialogueState): StepResult => {
  const misses = state.misses + 1;
  return { state: keep(state, misses), effects: [{ kind: "OfferCropChoices", reason: misses > 1 ? "not_understood_again" : "not_understood" }] };
};

const notYet = (state: DialogueState): StepResult => ({
  state: idle(state),
  effects: [{ kind: "OfferCropChoices", reason: "not_yet" }],
});

const handlers: { [K in IntentKind]?: Handler<K> } = {
  ASK_PRICE: (state, intent) => {
    if (intent.crop) return { state: idle(state, intent.crop), effects: [{ kind: "ShowPrice", crop: intent.crop }] };
    return {
      state: { kind: "NEED_CROP", for: "ASK_PRICE", ...(state.lastCrop ? { lastCrop: state.lastCrop } : {}), misses: 0 },
      effects: [{ kind: "OfferCropChoices", reason: "need_crop" }],
    };
  },
  HELP: (state) => ({ state: keep(state, 0), effects: [{ kind: "OfferCropChoices", reason: "help" }] }),
  UNKNOWN: miss,
  // A lone "yes", "no" or "repeat" means nothing until the app has asked something (Phases 2–3).
  YES: miss,
  NO: miss,
  REPEAT: miss,
};

export function step(state: DialogueState, intent: Intent): StepResult {
  const handler = (handlers[intent.kind] ?? notYet) as Handler<IntentKind>;
  return handler(state, intent);
}
