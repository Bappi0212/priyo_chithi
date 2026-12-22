import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requireAdminPage } from "@/lib/auth/server";
import { getSettingsForAdmin, getWishesForAdmin } from "@/lib/data/admin";
import { getDisplayName } from "@/lib/invitation";
import type { SiteSettings } from "@/lib/types";
import { storageErrorNotice } from "./storage-notice";
import { WishesManager } from "./wishes-manager";

/** Request-time loader for /admin/wishes/[id]. Render inside `<Suspense>`. */
export async function WishesData({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connection();
  const path = `/admin/wishes/${encodeURIComponent(id)}`;
  await requireAdminPage(path);

  let loaded: [Awaited<ReturnType<typeof getWishesForAdmin>>, SiteSettings];
  try {
    loaded = await Promise.all([getWishesForAdmin(id), getSettingsForAdmin()]);
  } catch (error) {
    return storageErrorNotice(error, path);
  }
  const [result, settings] = loaded;
  if (!result) notFound();

  const { invitation, wishes } = result;
  return (
    <WishesManager
      invitation={{
        id: invitation.id,
        slug: invitation.slug,
        type: invitation.type,
        title: invitation.title,
        displayName: getDisplayName(invitation),
        wishesEnabled: invitation.content.wishes_enabled,
      }}
      domain={settings.domain}
      wishes={wishes}
    />
  );
}
