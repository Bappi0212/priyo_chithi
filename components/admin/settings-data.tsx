import { connection } from "next/server";
import { requireAdminPage } from "@/lib/auth/server";
import { getSettingsForAdmin } from "@/lib/data/admin";
import type { SiteSettings } from "@/lib/types";
import { SettingsForm } from "./settings-form";
import { storageErrorNotice } from "./storage-notice";

/** Request-time loader for /admin/settings. Render inside `<Suspense>`. */
export async function SettingsData() {
  await connection();
  await requireAdminPage("/admin/settings");
  let settings: SiteSettings;
  try {
    settings = await getSettingsForAdmin();
  } catch (error) {
    return storageErrorNotice(error, "/admin/settings");
  }
  return <SettingsForm settings={settings} />;
}
