import { NextResponse } from "next/server";
import { AUTH } from "@/lib/constants";
import {
  checkAdminPassword,
  createSessionToken,
  getAuthConfig,
  isSecureRequest,
  sessionCookieOptions,
} from "@/lib/auth/session";
import { handleRouteError, jsonError, jsonOk, parseJsonBody } from "@/lib/server/api";
import { createRateLimiter } from "@/lib/server/rate-limit";
import { getClientIp, isSameOrigin } from "@/lib/server/request";
import { loginSchema } from "@/lib/validation";

/** 8 attempts per 10 minutes per client IP. */
const loginLimiter = createRateLimiter("admin-login", [
  { limit: 8, windowMs: 10 * 60 * 1000 },
]);

/**
 * Ceiling across all clients. A client that reaches a bare Node server can
 * forge its forwarded address and so dodge the per-IP rule; this caps the
 * guessing rate regardless (about 8,600 guesses a day at most).
 */
const globalLoginLimiter = createRateLimiter("admin-login-global", [
  { limit: 60, windowMs: 10 * 60 * 1000 },
]);
const GLOBAL_KEY = "all";

export async function POST(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request)) {
      return jsonError(403, "forbidden_origin", "Cross-origin requests are not allowed.");
    }
    if (!getAuthConfig().loginEnabled) {
      return jsonError(
        503,
        "admin_password_missing",
        "ADMIN_PASSWORD is not set, so admin login is disabled.",
      );
    }

    const ip = getClientIp(request);
    const globalDecision = globalLoginLimiter.consume(GLOBAL_KEY);
    const decision = globalDecision.allowed ? loginLimiter.consume(ip) : globalDecision;
    if (!decision.allowed) {
      return jsonError(429, "rate_limited", "Too many attempts. Try again later.", {
        headers: { "Retry-After": String(decision.retryAfterSeconds) },
      });
    }

    const body = await parseJsonBody(request, loginSchema, 4 * 1024);
    if (!body.ok) return body.response;

    if (!(await checkAdminPassword(body.data.password))) {
      return jsonError(401, "invalid_credentials", "The password is not correct.");
    }
    const token = await createSessionToken();
    if (!token) {
      return jsonError(
        503,
        "admin_password_missing",
        "ADMIN_PASSWORD is not set, so admin login is disabled.",
      );
    }

    loginLimiter.reset(ip);
    const response: NextResponse = jsonOk({ authenticated: true });
    response.cookies.set(
      AUTH.cookieName,
      token,
      sessionCookieOptions(isSecureRequest(request)),
    );
    return response;
  } catch (error) {
    return handleRouteError(error, "api/admin/login");
  }
}
