import "server-only";

import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/server";
import { getSettingsForAdmin, getWishesForAdmin } from "@/lib/data/admin";
import { getOgImagePath } from "@/lib/og";
import type { PublicBrand, SiteSettings } from "@/lib/types";
import { InvitationStudio } from "./invitation-studio";

/** Real guest wishes shown on the preview's wish wall. */
const PREVIEW_WISHES = 6;

function toBrand(settings: SiteSettings): PublicBrand {
  return {
    whatsapp_number: settings.whatsapp_number,
    facebook_url: settings.facebook_url,
    domain: settings.domain,
  };
}

/** Request-time loader for /admin/new. Render inside `<Suspense>`. */
export async function NewStudioData() {
  await requireAdminPage("/admin/new");
  const settings = await getSettingsForAdmin();
  return (
    <InvitationStudio invitation={null} wishes={[]} brand={toBrand(settings)} ogImagePath={null} />
  );
}

/** Request-time loader for /admin/edit/[id]. Render inside `<Suspense>`. */
export async function EditStudioData({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdminPage(`/admin/edit/${encodeURIComponent(id)}`);

  const [result, settings] = await Promise.all([getWishesForAdmin(id), getSettingsForAdmin()]);
  if (!result) notFound();

  const { invitation, wishes } = result;
  return (
    <InvitationStudio
      invitation={invitation}
      wishes={wishes.filter((wish) => wish.message.trim() !== "").slice(0, PREVIEW_WISHES)}
      brand={toBrand(settings)}
      ogImagePath={getOgImagePath(invitation)}
    />
  );
}
