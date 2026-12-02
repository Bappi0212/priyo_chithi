"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import { AdminContainer } from "@/components/admin/page-header";
import { Button, ButtonLink, EmptyState } from "@/components/ui";

export default function AdminError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <AdminContainer width="narrow">
      <EmptyState
        icon={<TriangleAlert />}
        title="Something went wrong"
        description="The page could not be loaded. Check your connection and try again. কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন।"
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button leftIcon={<RotateCw />} onClick={() => retry()}>
              Try again
            </Button>
            <ButtonLink href="/admin" variant="secondary">
              Back to dashboard
            </ButtonLink>
          </div>
        }
      />
    </AdminContainer>
  );
}
