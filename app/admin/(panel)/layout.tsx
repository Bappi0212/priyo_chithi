import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AdminChrome } from "@/components/admin/admin-chrome";
import { DevPasswordStrip, StorageBadge } from "@/components/admin/admin-status";
import { ToastProvider } from "@/components/ui";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true },
};

/** Static chrome; everything that needs the session sits inside <Suspense>. */
export default function AdminPanelLayout({ children }: { children: ReactNode }) {
  return (
    <div lang="en" className="bg-ivory-100 text-ink-900">
      <ToastProvider>
        <AdminChrome
          sidebarStatus={
            <Suspense fallback={<StatusPlaceholder />}>
              <StorageBadge />
            </Suspense>
          }
          topStatus={
            <Suspense fallback={<StatusPlaceholder />}>
              <StorageBadge compact />
            </Suspense>
          }
          banner={
            <Suspense fallback={null}>
              <DevPasswordStrip />
            </Suspense>
          }
        >
          {children}
        </AdminChrome>
      </ToastProvider>
    </div>
  );
}

function StatusPlaceholder() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-8 w-24 animate-pulse rounded-full bg-ink-400/15"
    />
  );
}
