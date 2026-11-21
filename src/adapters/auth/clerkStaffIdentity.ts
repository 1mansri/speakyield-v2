import { auth } from "@clerk/nextjs/server";
import type { StaffActor, StaffIdentity } from "@/core/ports/staffIdentity";

/**
 * The signed-in buyer, partner or admin, from Clerk (CLAUDE.md rule 10: Clerk's server SDK is
 * imported only here). The admin role is Clerk public metadata (`{ "role": "admin" }`, set by hand
 * for team members), copied into the session token by the claim `{ "role": "{{user.public_metadata.role}}" }`
 * (Clerk dashboard, Sessions, Customize session token), so no Clerk API call is made per request.
 * Clerk refreshes the token every 60 s, so a new admin may need a minute or a fresh sign-in.
 */
export class ClerkStaffIdentity implements StaffIdentity {
  async current(): Promise<StaffActor | null> {
    const { isAuthenticated, userId, sessionClaims } = await auth();
    if (!isAuthenticated || !userId) return null;
    return { userId, isAdmin: sessionClaims?.role === "admin" };
  }
}
