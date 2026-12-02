import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsData } from "@/components/admin/settings-data";
import { SettingsSkeleton } from "@/components/admin/skeletons";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsData />
    </Suspense>
  );
}
