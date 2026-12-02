import { NextResponse } from "next/server";
import { AUTH } from "@/lib/constants";
import { requireAdminApi } from "@/lib/auth/server";
import { isSecureRequest, sessionCookieOptions } from "@/lib/auth/session";
import { handleRouteError, jsonOk } from "@/lib/server/api";

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;

    const response: NextResponse = jsonOk({ authenticated: false });
    response.cookies.set(
      AUTH.cookieName,
      "",
      sessionCookieOptions(isSecureRequest(request), 0),
    );
    return response;
  } catch (error) {
    return handleRouteError(error, "api/admin/logout");
  }
}
