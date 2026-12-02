import { requireAdminApi } from "@/lib/auth/server";
import { deleteWish } from "@/lib/data/mutations";
import { handleRouteError, jsonError, jsonOk } from "@/lib/server/api";

type Context = { params: Promise<{ wishId: string }> };

export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;
    const { wishId } = await params;
    return (await deleteWish(wishId))
      ? jsonOk({ deleted: true })
      : jsonError(404, "not_found", "Wish not found.");
  } catch (error) {
    return handleRouteError(error, "api/admin/wishes/[wishId] DELETE");
  }
}
