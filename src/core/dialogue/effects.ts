import type { ChooseCropReason } from "../replies/turnResponse";

/** What a dialogue step asks the use case to do: data, not screens (docs/05 §4, rule 14). */
export type Effect = { kind: "ShowPrice"; crop: string } | { kind: "OfferCropChoices"; reason: ChooseCropReason };
