import "server-only";

import type { ReactElement } from "react";
import { DatabaseZap, RotateCw } from "lucide-react";
import { AdminContainer } from "@/components/admin/page-header";
import { ButtonLink, EmptyState } from "@/components/ui";
import { isStorageUnavailableError } from "@/lib/server/errors";

/**
 * Shown instead of an admin page when storage cannot be used (Supabase tables
 * not created yet, wrong key, project unreachable, read-only local mode).
 * A thrown error would reach `error.tsx`, where production hides the message
 * behind a digest; `StorageUnavailableError` messages are written to be shown
 * to the admin and never contain secrets.
 */
function StorageSetupNotice({ message, retryHref }: { message: string; retryHref: string }) {
  return (
    <AdminContainer width="narrow">
      <EmptyState
        icon={<DatabaseZap />}
        title="Storage is not ready"
        description={
          <>
            <span className="block">{message}</span>
            <span className="mt-2 block text-sm">
              Setup steps: see “Going live: Supabase + Vercel” in README.md.
            </span>
          </>
        }
        action={
          <ButtonLink href={retryHref} prefetch={false} leftIcon={<RotateCw />}>
            Try again
          </ButtonLink>
        }
      />
    </AdminContainer>
  );
}

/**
 * For an admin data loader's `catch`: renders the setup notice for a storage
 * error and rethrows anything else (including Next.js redirect / notFound
 * signals), so `error.tsx` still handles real bugs.
 */
export function storageErrorNotice(error: unknown, retryHref: string): ReactElement {
  if (!isStorageUnavailableError(error)) throw error;
  console.warn(`[admin] storage unavailable on ${retryHref}:`, error.message);
  return <StorageSetupNotice message={error.message} retryHref={retryHref} />;
}
