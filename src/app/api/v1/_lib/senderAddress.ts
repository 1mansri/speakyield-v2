/**
 * A one-way key for the sender's address, for the hourly limit; the address itself is not kept.
 * Only what our own proxy wrote is trusted: `x-real-ip`, which Vercel sets from the connection
 * (overwriting any value the client sent), else the last `x-forwarded-for` hop, which the nearest
 * proxy appended. The first hop is whatever the client sent, so it is never used. On the standby
 * (Dokploy's Traefik) check that the proxy overwrites `x-real-ip` too. Whatever this returns, the
 * limit for everyone together still caps a flood.
 */
export function senderAddress(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const hops = (headers.get("x-forwarded-for") ?? "").split(",").map((h) => h.trim()).filter(Boolean);
  return hops.at(-1) ?? "unknown";
}
