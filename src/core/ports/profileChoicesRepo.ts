/** What a staff profile form offers, from the reference data (crops, markets, villages). */
export type ChoiceCrop = { id: number; slug: string; nameHi: string; nameEn: string; unitDisplay: "kg" | "quintal" };
export type ChoiceMarket = { id: number; nameHi: string; nameEn: string; district: string };
export type ChoiceVillage = { id: number; slug: string; nameHi: string; district: string };
export type ProfileChoiceLists = { crops: ChoiceCrop[]; markets: ChoiceMarket[]; villages: ChoiceVillage[] };

export interface ProfileChoicesRepo {
  /** One statement: every crop, market and village, in reference order. */
  lists(): Promise<ProfileChoiceLists>;
}
