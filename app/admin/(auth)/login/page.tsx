import type { Metadata } from "next";
import { Suspense } from "react";
import {
  LoginCardSkeleton,
  LoginContent,
  LoginShell,
} from "@/components/admin/login-screen";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false, nocache: true },
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <LoginShell>
      <Suspense fallback={<LoginCardSkeleton />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </LoginShell>
  );
}
