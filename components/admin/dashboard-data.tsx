import { connection } from "next/server";
import { requireAdminPage } from "@/lib/auth/server";
import { getDashboardData, type DashboardData as DashboardModel } from "@/lib/data/admin";
import { Dashboard } from "./dashboard";
import { toDashboardInvitation } from "./dashboard-model";
import { storageErrorNotice } from "./storage-notice";

/** Request-time loader for /admin. Render inside `<Suspense>`. */
export async function DashboardData() {
  await connection();
  await requireAdminPage("/admin");
  let data: DashboardModel;
  try {
    data = await getDashboardData();
  } catch (error) {
    return storageErrorNotice(error, "/admin");
  }
  return (
    <Dashboard
      invitations={data.invitations.map((item) => toDashboardInvitation(item, data.nowMs))}
      domain={data.settings.domain}
    />
  );
}
