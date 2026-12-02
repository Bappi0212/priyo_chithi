import { requireAdminApi } from "@/lib/auth/server";
import { getWishesForAdmin } from "@/lib/data/admin";
import { handleRouteError, jsonError } from "@/lib/server/api";
import { buildWishesCsv } from "@/lib/server/csv";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;
    const { id } = await params;

    const result = await getWishesForAdmin(id);
    if (!result) return jsonError(404, "not_found", "Invitation not found.");

    // Slugs are [a-z0-9-] only, so the filename is plain ASCII by construction.
    const filename = `${result.invitation.slug}-rsvp.csv`;
    return new Response(buildWishesCsv(result.wishes), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleRouteError(error, "api/admin/invitations/[id]/wishes/export GET");
  }
}
