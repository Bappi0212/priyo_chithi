import { requireAdminApi } from "@/lib/auth/server";
import { getWishesForAdmin } from "@/lib/data/admin";
import { handleRouteError, jsonError, jsonOk } from "@/lib/server/api";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;
    const { id } = await params;

    const result = await getWishesForAdmin(id);
    if (!result) return jsonError(404, "not_found", "Invitation not found.");
    const { invitation, wishes, stats } = result;
    return jsonOk({
      invitation: {
        id: invitation.id,
        slug: invitation.slug,
        title: invitation.title,
        type: invitation.type,
      },
      wishes,
      stats,
    });
  } catch (error) {
    return handleRouteError(error, "api/admin/invitations/[id]/wishes GET");
  }
}
