import "server-only";

/**
 * Best-effort client address for rate limiting.
 *
 * Uses the LAST hop of `x-forwarded-for`. Every value to its left was supplied
 * by whoever sent the request, so trusting the first hop would let a client
 * pick a fresh identity per request. The last hop is the one written by the
 * nearest party we actually rely on:
 * - Vercel replaces the header with the real client address;
 * - a reverse proxy (nginx `$proxy_add_x_forwarded_for`) appends the address
 *   it saw;
 * - `next start` without a proxy fills it with the socket address when the
 *   client did not send one.
 * A client talking straight to a bare Node server can still send its own
 * header, so callers that guard secrets also keep a global ceiling.
 */
export function getClientIp(request: Request): string {
  const hops = request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((hop) => hop.trim())
    .filter(Boolean);
  const last = hops?.[hops.length - 1];
  if (last) return last.slice(0, 64);
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  return "local";
}

/**
 * CSRF defence for state-changing requests: when the browser sends an
 * `Origin` header it must name this very host, and a request the browser
 * itself labels cross-site (`Sec-Fetch-Site`) is refused even without one.
 * Requests with neither header (curl, server-to-server) are not
 * browser-driven cross-site requests.
 */
export function isSameOrigin(request: Request): boolean {
  if (request.headers.get("sec-fetch-site")?.toLowerCase() === "cross-site") return false;

  const origin = request.headers.get("origin");
  if (origin === null) return true;

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const hosts = new Set<string>();
  const host = request.headers.get("host");
  if (host) hosts.add(host.toLowerCase());
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost) hosts.add(forwardedHost.toLowerCase());
  try {
    hosts.add(new URL(request.url).host.toLowerCase());
  } catch {
    // an unparsable request URL cannot widen the allow-list
  }
  return hosts.has(originHost);
}
