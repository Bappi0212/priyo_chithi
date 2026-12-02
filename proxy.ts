import { NextResponse, type NextRequest } from "next/server";
import { AUTH } from "@/lib/constants";
import { sanitizeNextPath, verifySessionToken } from "@/lib/auth/session";

/**
 * Optimistic admin gate. It only checks that the session cookie is validly
 * signed; every admin page and Route Handler verifies the session again.
 */

const LOGIN_API = "/api/admin/login";

function unauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: { code: "unauthorized", message: "Sign in to continue." } },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const authenticated = await verifySessionToken(
    request.cookies.get(AUTH.cookieName)?.value,
  );

  if (pathname.startsWith("/api/")) {
    if (pathname === LOGIN_API || authenticated) return NextResponse.next();
    return unauthorized();
  }

  const isLoginPage =
    pathname === AUTH.loginPath || pathname === `${AUTH.loginPath}/`;

  if (isLoginPage) {
    if (authenticated) {
      return NextResponse.redirect(new URL(AUTH.homePath, request.url));
    }
    return NextResponse.next();
  }

  if (!authenticated) {
    const url = new URL(AUTH.loginPath, request.url);
    url.searchParams.set("next", sanitizeNextPath(pathname + search));
    return NextResponse.redirect(url);
  }

  // Lets requireAdminPage() build a precise ?next= if the cookie expires mid-render.
  const forwarded = new Headers(request.headers);
  forwarded.set("x-admin-path", sanitizeNextPath(pathname + search));
  return NextResponse.next({ request: { headers: forwarded } });
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/api/upload"],
};
