import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AUTH } from "../constants";
import { isSameOrigin } from "../server/request";
import { jsonError } from "../server/api";
import { getAuthConfig, sanitizeNextPath, verifySessionToken } from "./session";

export { getAuthConfig };
export type { AuthConfig } from "./session";

/**
 * Server-side auth helpers that read the request cookie.
 * `proxy.ts` is only the first, optimistic gate: every admin page and
 * Route Handler verifies the session again through these functions.
 */

/** Whether the current request carries a valid admin session. Request-time only. */
export async function isAdminSession(): Promise<boolean> {
  // A session is only meaningful for a real request: wait for one so the
  // clock-based token check never runs inside a prerender or prefetch pass.
  await connection();
  const store = await cookies();
  return verifySessionToken(store.get(AUTH.cookieName)?.value);
}

/**
 * Guard for Server Components rendered inside `<Suspense>`: redirects to the
 * login page (with `?next=` set to the page being viewed when known).
 */
export async function requireAdminPage(nextPath?: string): Promise<void> {
  if (await isAdminSession()) return;
  const requested = nextPath ?? (await headers()).get("x-admin-path");
  const target = sanitizeNextPath(requested);
  const query =
    target === AUTH.homePath ? "" : `?next=${encodeURIComponent(target)}`;
  redirect(`${AUTH.loginPath}${query}`);
}

/**
 * Guard for admin Route Handlers. Returns the response to send back
 * (401 unauthenticated, 403 cross-origin write) or `null` to proceed.
 */
export async function requireAdminApi(request: Request): Promise<Response | null> {
  if (!(await isAdminSession())) {
    return jsonError(401, "unauthorized", "Sign in to continue.");
  }
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD" && !isSameOrigin(request)) {
    return jsonError(403, "forbidden_origin", "Cross-origin requests are not allowed.");
  }
  return null;
}
