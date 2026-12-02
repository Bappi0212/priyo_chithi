import { requireAdminApi } from "@/lib/auth/server";
import { getDashboardData } from "@/lib/data/admin";
import { createInvitation, InvitationRuleError } from "@/lib/data/mutations";
import { handleRouteError, jsonError, jsonOk, parseJsonBody } from "@/lib/server/api";
import { invitationInputSchema } from "@/lib/validation";

export async function GET(request: Request): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;
    const { invitations } = await getDashboardData();
    return jsonOk({ invitations });
  } catch (error) {
    return handleRouteError(error, "api/admin/invitations GET");
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;

    const body = await parseJsonBody(request, invitationInputSchema);
    if (!body.ok) return body.response;

    const invitation = await createInvitation(body.data);
    return jsonOk({ invitation }, 201);
  } catch (error) {
    if (error instanceof InvitationRuleError) {
      return jsonError(400, "validation_failed", error.message, { fields: error.fields });
    }
    return handleRouteError(error, "api/admin/invitations POST");
  }
}
