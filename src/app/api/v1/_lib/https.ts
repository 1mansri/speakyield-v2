/**
 * Whether the browser reached us over HTTPS. Behind Vercel's or Dokploy's proxy the app itself
 * sees plain HTTP, so the proxy's x-forwarded-proto decides. A Secure cookie on a plain-HTTP
 * origin (the Docker image opened from a phone on the local network) would be dropped, and every
 * tap would then answer SESSION_REQUIRED.
 */
export function reachedOverHttps(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return (forwarded ?? new URL(request.url).protocol.replace(":", "")) === "https";
}
