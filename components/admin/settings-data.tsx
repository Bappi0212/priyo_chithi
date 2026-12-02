import { connection } from "next/server";
import { requireAdminPage } from "@/lib/auth/server";
import { getSettingsForAdmin } from "@/lib/data/admin";
import { SettingsForm } from "./settings-form";

/** Request-time loader for /admin/settings. Render inside `<Suspense>`. */
export async function SettingsData() {
  await connection();
  await requireAdminPage("/admin/settings");
  return <SettingsForm settings={await getSettingsForAdmin()} />;
}
