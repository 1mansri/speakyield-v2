/**
 * Who is signed in on the staff side (buyers, delivery partners, admins; D48). Clerk sits behind
 * this port, so core and the tests never see it (CLAUDE.md rule 10). Whether someone is a buyer or
 * a partner is our database's business (their profile), not the sign-in provider's; only the
 * admin role comes from the sign-in provider, set by hand for team members.
 */
export type StaffActor = { userId: string; isAdmin: boolean };

export interface StaffIdentity {
  /** The signed-in person, or null when nobody is signed in. */
  current(): Promise<StaffActor | null>;
}
