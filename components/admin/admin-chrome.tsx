"use client";

import {
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { Logo, LogoWordmark } from "@/components/brand";
import { IconButton, Spinner, useToast } from "@/components/ui";
import { apiFetch, getErrorMessage } from "@/lib/client/api";
import { cn } from "@/lib/utils";

const LOGIN_PATH = "/admin/login";

interface NavItem {
  href: string;
  label: string;
  /** Short label for the phone tab bar. */
  shortLabel: string;
  bn: string;
  icon: LucideIcon;
  external?: boolean;
  /** Extra path prefixes that keep this item highlighted. */
  alsoActiveFor?: readonly string[];
}

const NAV: readonly NavItem[] = [
  {
    href: "/admin",
    label: "Dashboard",
    shortLabel: "Dashboard",
    bn: "ড্যাশবোর্ড",
    icon: LayoutDashboard,
    alsoActiveFor: ["/admin/wishes", "/admin/edit"],
  },
  {
    href: "/admin/new",
    label: "New invitation",
    shortLabel: "New invite",
    bn: "নতুন চিঠি",
    icon: Plus,
  },
  {
    href: "/admin/settings",
    label: "Settings",
    shortLabel: "Settings",
    bn: "সেটিংস",
    icon: Settings,
  },
  {
    href: "/",
    label: "View site",
    shortLabel: "View site",
    bn: "সাইট দেখুন",
    icon: ExternalLink,
    external: true,
  },
];

function isActive(item: NavItem, pathname: string | null): boolean {
  if (!pathname || item.external) return false;
  if (pathname === item.href) return true;
  if (item.href !== "/admin" && pathname.startsWith(`${item.href}/`)) return true;
  return (item.alsoActiveFor ?? []).some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon-700";

function SidebarLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="space-y-1">
      {NAV.map((item) => {
        const active = isActive(item, pathname);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              prefetch={item.external ? false : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-base leading-[1.5] transition-colors duration-200",
                FOCUS,
                active
                  ? "bg-maroon-900/[0.07] font-semibold text-maroon-900"
                  : "font-medium text-ink-700 hover:bg-maroon-900/[0.05] hover:text-maroon-900",
              )}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-gold-500"
                />
              ) : null}
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <span className="min-w-0 flex-1">{item.label}</span>
              <span className="text-[15px] font-normal text-ink-500">{item.bn}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function TabBarLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="grid grid-cols-4">
      {NAV.map((item) => {
        const active = isActive(item, pathname);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
              prefetch={item.external ? false : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-[15px] leading-[1.4] transition-colors duration-200",
                FOCUS,
                active ? "font-semibold text-maroon-900" : "font-medium text-ink-600",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200",
                  active && "bg-maroon-900/10",
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="max-w-full truncate">{item.shortLabel}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Reads the pathname for the active state; its fallback renders the same links unhighlighted. */
function ActiveNav({ variant }: { variant: "sidebar" | "tabs" }) {
  const pathname = usePathname();
  return variant === "sidebar" ? (
    <SidebarLinks pathname={pathname} />
  ) : (
    <TabBarLinks pathname={pathname} />
  );
}

export interface AdminChromeProps {
  children: ReactNode;
  /** Storage badge for the sidebar (request-time, wrap in Suspense). */
  sidebarStatus: ReactNode;
  /** Compact storage badge for the phone top bar. */
  topStatus: ReactNode;
  /** Full-width strip above the content (dev password warning). */
  banner: ReactNode;
}

/** Sidebar on desktop; top bar and bottom tab bar on phones. */
export function AdminChrome({
  children,
  sidebarStatus,
  topStatus,
  banner,
}: AdminChromeProps) {
  const router = useRouter();
  const toast = useToast();
  const [signingOut, setSigningOut] = useState(false);

  const logout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    const result = await apiFetch<{ authenticated: boolean }>("/api/admin/logout", {
      method: "POST",
    });
    if (!result.ok) {
      setSigningOut(false);
      toast.error("Could not log out", getErrorMessage(result));
      return;
    }
    router.replace(LOGIN_PATH);
    router.refresh();
  };

  return (
    <div className="min-h-dvh lg:pl-72">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-72 flex-col border-e border-gold-500/30 bg-ivory-50 lg:flex">
        <div className="px-6 pt-7 pb-6">
          <Link
            href="/admin"
            aria-label="Priyo Chithi admin dashboard"
            className={cn("inline-flex rounded-lg", FOCUS)}
          >
            <LogoWordmark size="md" />
          </Link>
          <p className="mt-3 text-[15px] leading-[1.6] text-ink-500">
            Admin panel · অ্যাডমিন প্যানেল
          </p>
        </div>
        <nav aria-label="Admin" className="flex-1 overflow-y-auto px-4">
          <Suspense fallback={<SidebarLinks pathname={null} />}>
            <ActiveNav variant="sidebar" />
          </Suspense>
        </nav>
        <div className="space-y-3 border-t border-gold-500/30 p-4">
          <div className="px-1">{sidebarStatus}</div>
          <button
            type="button"
            onClick={logout}
            disabled={signingOut}
            className={cn(
              "flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 text-base font-medium text-ink-700 transition-colors duration-200 hover:bg-red-600/[0.07] hover:text-red-800 disabled:opacity-60",
              FOCUS,
            )}
          >
            {signingOut ? (
              <Spinner size="1.25rem" />
            ) : (
              <LogOut aria-hidden="true" className="size-5 shrink-0" />
            )}
            <span className="flex-1 text-start">Log out</span>
            <span className="text-[15px] font-normal text-ink-500">লগ আউট</span>
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-3 border-b border-gold-500/30 bg-ivory-50/95 px-4 backdrop-blur-sm lg:hidden">
        <Link
          href="/admin"
          aria-label="Priyo Chithi admin dashboard"
          className={cn("flex items-center gap-2 rounded-lg py-1.5", FOCUS)}
        >
          <Logo size={30} />
          <span className="font-serif text-lg leading-[1.45] font-semibold text-maroon-900">
            প্রিয় চিঠি
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          {topStatus}
          <IconButton
            aria-label="Log out"
            title="Log out · লগ আউট"
            variant="ghost"
            loading={signingOut}
            icon={<LogOut />}
            onClick={logout}
          />
        </div>
      </header>

      {banner}

      <main className="min-w-0 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-14">
        {children}
      </main>

      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-gold-500/30 bg-ivory-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
      >
        <Suspense fallback={<TabBarLinks pathname={null} />}>
          <ActiveNav variant="tabs" />
        </Suspense>
      </nav>
    </div>
  );
}
