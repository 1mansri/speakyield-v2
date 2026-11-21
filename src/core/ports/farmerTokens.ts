/**
 * The website farmer's cookie value (D48 c): issued only after the agent's confirmation call, and
 * tied to the farmer's record. Signed, so it cannot be made up or changed.
 */
export interface FarmerTokens {
  issue(farmerId: string, expiresAt: string): string;
  /** The farmer's id, or null when the token is forged, changed or past its time at `now`. */
  verify(token: string, now: string): string | null;
}
