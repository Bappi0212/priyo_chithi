import { requireAdminApi } from "@/lib/auth/server";
import { getSettingsForAdmin } from "@/lib/data/admin";
import { updateSettings } from "@/lib/data/mutations";
import { handleRouteError, jsonOk, parseJsonBody } from "@/lib/server/api";
import { settingsPatchSchema } from "@/lib/validation";

export async function GET(request: Request): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;
    return jsonOk({ settings: await getSettingsForAdmin() });
  } catch (error) {
    return handleRouteError(error, "api/admin/settings GET");
  }
}

export async function PUT(request: Request): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;

    const body = await parseJsonBody(request, settingsPatchSchema, 16 * 1024);
    if (!body.ok) return body.response;

    return jsonOk({ settings: await updateSettings(body.data) });
  } catch (error) {
    return handleRouteError(error, "api/admin/settings PUT");
  }
}
