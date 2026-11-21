import type { IndianMobile } from "@/core/domain/phone";
import { CallNotPlacedError, type CallPlacer, type CallPurpose } from "@/core/ports/callPlacer";

/** Records calls instead of placing them; `fail` makes the next calls fail as a vendor outage would. */
export class FakeCallPlacer implements CallPlacer {
  placed: { to: IndianMobile; purpose: CallPurpose; vars: Record<string, string>; attemptId: string }[] = [];
  fail = false;

  async placeCall(to: IndianMobile, purpose: CallPurpose, vars: Record<string, string>): Promise<{ attemptId: string }> {
    if (this.fail) throw new CallNotPlacedError("fake outage");
    const attemptId = `attempt-${this.placed.length + 1}`;
    this.placed.push({ to, purpose, vars: { ...vars }, attemptId });
    return { attemptId };
  }
}
