import type { Metadata } from "next";
import { Suspense } from "react";
import { NewStudioData } from "@/components/admin/studio/studio-data";
import { StudioSkeleton } from "@/components/admin/studio/studio-skeleton";

export const metadata: Metadata = {
  title: "New invitation",
  robots: { index: false, follow: false, nocache: true },
};

export default function NewInvitationPage() {
  return (
    <Suspense fallback={<StudioSkeleton label="Opening the studio…" />}>
      <NewStudioData />
    </Suspense>
  );
}
