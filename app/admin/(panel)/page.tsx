import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardData } from "@/components/admin/dashboard-data";
import { DashboardSkeleton } from "@/components/admin/skeletons";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardData />
    </Suspense>
  );
}
