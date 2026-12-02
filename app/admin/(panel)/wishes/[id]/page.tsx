import type { Metadata } from "next";
import { Suspense } from "react";
import { WishesData } from "@/components/admin/wishes-data";
import { WishesSkeleton } from "@/components/admin/skeletons";

export const metadata: Metadata = {
  title: "Wishes & RSVPs",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminWishesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<WishesSkeleton />}>
      <WishesData params={params} />
    </Suspense>
  );
}
