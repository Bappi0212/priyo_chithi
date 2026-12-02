import type { Metadata } from "next";
import { Suspense } from "react";
import { EditStudioData } from "@/components/admin/studio/studio-data";
import { StudioSkeleton } from "@/components/admin/studio/studio-skeleton";

export const metadata: Metadata = {
  title: "Edit invitation",
  robots: { index: false, follow: false, nocache: true },
};

export default function EditInvitationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<StudioSkeleton label="Loading the invitation…" />}>
      <EditStudioData params={params} />
    </Suspense>
  );
}
