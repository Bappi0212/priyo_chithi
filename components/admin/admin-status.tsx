import { connection } from "next/server";
import { Database, HardDrive, TriangleAlert } from "lucide-react";
import { requireAdminPage, getAuthConfig } from "@/lib/auth/server";
import { getRepository } from "@/lib/storage";

/**
 * Request-time status of the admin panel. Both components read the session
 * cookie first, so they must be rendered inside `<Suspense>`.
 */

/** Which database the panel is talking to: the local JSON file or Supabase. */
export async function StorageBadge({ compact = false }: { compact?: boolean }) {
  await connection();
  await requireAdminPage();
  const mode = getRepository().mode;
  const local = mode === "local";
  const Icon = local ? HardDrive : Database;

  return (
    <span
      className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-gold-500/40 bg-gold-50 px-3 text-[15px] leading-[1.5] font-medium text-gold-900"
      title={
        local
          ? "Data is stored in a local JSON file on this machine"
          : "Data is stored in Supabase"
      }
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {local ? (
        compact ? (
          <>
            <span className="sm:hidden">Local</span>
            <span className="hidden sm:inline">Local mode · JSON file</span>
          </>
        ) : (
          "Local mode · JSON file"
        )
      ) : (
        "Supabase"
      )}
    </span>
  );
}

/** Reminder shown only while `next dev` accepts the built-in password. */
export async function DevPasswordStrip() {
  await connection();
  await requireAdminPage();
  if (!getAuthConfig().devFallbackActive) return null;

  return (
    <div
      role="status"
      className="flex items-start gap-3 border-b border-amber-600/30 bg-amber-50 px-4 py-2.5 text-[15px] leading-[1.65] text-amber-900 sm:px-6"
    >
      <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
      <p>
        Development mode: signed in with the built-in dev password. Set{" "}
        <code className="rounded bg-amber-100 px-1 font-mono text-sm">ADMIN_PASSWORD</code>{" "}
        before going live.
      </p>
    </div>
  );
}
