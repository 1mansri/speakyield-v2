import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * Clerk's request handler for src/proxy.ts (CLAUDE.md rule 10: Clerk's server SDK is imported only
 * in src/adapters/auth). It only lets Clerk read the session; every staff page and route handler
 * decides access for itself through the StaffIdentity port.
 */
export const clerkProxy = clerkMiddleware();
