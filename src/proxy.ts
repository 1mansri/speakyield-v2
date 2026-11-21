import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * Clerk reads the session on the staff side only (CLAUDE.md rule 10, docs/02 "Sign-in boundary").
 * The matcher lists the staff pages and the staff API and nothing else, so the farmer app, the
 * landing page and the farmer API never run Clerk and never make a request to it. Access is not
 * decided here: every staff page and route handler checks for itself through the StaffIdentity port.
 */
export default clerkMiddleware();

export const config = {
  matcher: [
    "/sign-in/:path*",
    "/sign-up/:path*",
    "/join/:path*",
    "/buyer/:path*",
    "/delivery/:path*",
    "/admin/:path*",
    "/api/v1/buyers/:path*",
    "/api/v1/partners/:path*",
    "/api/v1/admin/:path*",
  ],
};
