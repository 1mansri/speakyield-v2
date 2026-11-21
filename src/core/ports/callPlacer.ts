import type { IndianMobile } from "../domain/phone";

/** Why the agent calls out (D48 c; B4 adds the buyer's deal call). */
export type CallPurpose = "confirm_phone";

/** Places one outbound call by the phone agent (Sarvam instant outbound, D49 e). */
export interface CallPlacer {
  /** Returns the vendor's attempt id. Throws CallNotPlacedError when the call could not be placed. */
  placeCall(to: IndianMobile, purpose: CallPurpose, vars: Record<string, string>): Promise<{ attemptId: string }>;
}

export class CallNotPlacedError extends Error {
  constructor(reason: string) {
    super(`call not placed: ${reason}`);
    this.name = "CallNotPlacedError";
  }
}
