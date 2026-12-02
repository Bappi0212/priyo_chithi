import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoWordmark } from "@/components/brand";
import { Skeleton } from "@/components/ui";
import { AlponaCorners } from "@/components/ornaments";
import { AUTH } from "@/lib/constants";
import { getAuthConfig } from "@/lib/auth/server";
import { sanitizeNextPath } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

/** Maroon backdrop with gold alpona corners and one ivory card. */
export function LoginShell({ children }: { children: ReactNode }) {
  return (
    <div
      lang="en"
      className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-maroon-950 px-4 py-10"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,var(--color-maroon-800),transparent_70%)] opacity-80"
      />
      <AlponaCorners
        inset={10}
        size={110}
        strokeWidth={1}
        className="-z-10 text-gold-300/40 sm:hidden"
      />
      <AlponaCorners
        inset={20}
        size={190}
        strokeWidth={1}
        className="-z-10 hidden text-gold-300/40 sm:block"
      />

      <main className="w-full max-w-md">
        <div className="relative rounded-3xl border border-gold-500/50 bg-ivory-50 p-6 shadow-luxe outline outline-1 -outline-offset-[7px] outline-gold-500/30 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <LogoWordmark layout="stacked" size="lg" />
            <h1 className="mt-6 font-serif text-2xl leading-[1.45] font-semibold text-maroon-900">
              Admin sign in
            </h1>
            <p className="mt-1 text-base leading-[1.75] text-ink-600">
              অ্যাডমিন লগইন
              <span className="block text-[15px] text-ink-500">
                Enter your password to manage invitations.
              </span>
            </p>
          </div>
          <div className="mt-7">{children}</div>
        </div>
        <p className="mt-6 text-center">
          <Link
            href="/"
            prefetch={false}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-base text-gold-200 underline-offset-4 hover:text-gold-100 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to priyochithi.com
          </Link>
        </p>
      </main>
    </div>
  );
}

export function LoginCardSkeleton() {
  return (
    <div className="space-y-5">
      <span className="sr-only" role="status">
        Loading sign in…
      </span>
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
      <Skeleton className="h-14 w-full rounded-2xl" />
    </div>
  );
}

/**
 * Resolves `?next=` and the auth configuration at request time (never at
 * build time: the password may only exist in the runtime environment).
 */
export async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const config = getAuthConfig();

  return (
    <LoginForm
      next={sanitizeNextPath(rawNext)}
      loginEnabled={config.loginEnabled}
      devPassword={config.devFallbackActive ? AUTH.devFallbackPassword : null}
    />
  );
}
