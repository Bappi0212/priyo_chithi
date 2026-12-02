import { connection } from "next/server";
import { requireAdminPage } from "@/lib/auth/server";
import { getDashboardData } from "@/lib/data/admin";
import { Dashboard } from "./dashboard";
import { toDashboardInvitation } from "./dashboard-model";

/** Request-time loader for /admin. Render inside `<Suspense>`. */
export async function DashboardData() {
  await connection();
  await requireAdminPage("/admin");
  const data = await getDashboardData();
  return (
    <Dashboard
      invitations={data.invitations.map(toDashboardInvitation)}
      domain={data.settings.domain}
    />
  );
}
