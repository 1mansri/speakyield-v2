import type { StaffActor, StaffIdentity } from "@/core/ports/staffIdentity";

/** Test fake: whoever `actor` is set to is signed in; null means signed out. */
export class FixedStaffIdentity implements StaffIdentity {
  constructor(public actor: StaffActor | null = null) {}

  async current(): Promise<StaffActor | null> {
    return this.actor ? { ...this.actor } : null;
  }
}
