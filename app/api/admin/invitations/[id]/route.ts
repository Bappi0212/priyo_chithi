import { requireAdminApi } from "@/lib/auth/server";
import { getInvitationForEdit } from "@/lib/data/admin";
import {
  deleteInvitation,
  InvitationRuleError,
  updateInvitation,
} from "@/lib/data/mutations";
import { handleRouteError, jsonError, jsonOk, parseJsonBody } from "@/lib/server/api";
import { invitationPatchSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

const notFound = () => jsonError(404, "not_found", "Invitation not found.");

export async function GET(request: Request, { params }: Context): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;
    const { id } = await params;
    const invitation = await getInvitationForEdit(id);
    return invitation ? jsonOk({ invitation }) : notFound();
  } catch (error) {
    return handleRouteError(error, "api/admin/invitations/[id] GET");
  }
}

export async function PATCH(request: Request, { params }: Context): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;
    const { id } = await params;

    const body = await parseJsonBody(request, invitationPatchSchema);
    if (!body.ok) return body.response;

    const invitation = await updateInvitation(id, body.data);
    return invitation ? jsonOk({ invitation }) : notFound();
  } catch (error) {
    if (error instanceof InvitationRuleError) {
      return jsonError(400, "validation_failed", error.message, { fields: error.fields });
    }
    return handleRouteError(error, "api/admin/invitations/[id] PATCH");
  }
}

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;
    const { id } = await params;
    return (await deleteInvitation(id)) ? jsonOk({ deleted: true }) : notFound();
  } catch (error) {
    return handleRouteError(error, "api/admin/invitations/[id] DELETE");
  }
}
