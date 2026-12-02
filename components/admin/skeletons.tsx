import { Skeleton } from "@/components/ui";
import { AdminContainer } from "./page-header";

function HeaderSkeleton({ withAction = false }: { withAction?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-gold-500/30 pb-5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-3">
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>
      {withAction ? <Skeleton className="h-12 w-full rounded-xl sm:w-48" /> : null}
    </div>
  );
}

function StatSkeletons({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-gold-500/25 bg-white p-4 shadow-card"
        >
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="mt-4 h-8 w-14" />
          <Skeleton className="mt-2 h-4 w-24 max-w-full" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <AdminContainer>
      <span className="sr-only" role="status">
        Loading dashboard…
      </span>
      <HeaderSkeleton withAction />
      <StatSkeletons count={6} />
      <div className="mt-8 space-y-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full max-w-md rounded-xl" />
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-gold-500/25 bg-white p-4 shadow-card"
          >
            <div className="flex gap-3">
              <Skeleton className="h-[4.5rem] w-14 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2.5">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-6 w-2/3 rounded-full" />
              </div>
            </div>
            <Skeleton className="mt-4 h-11 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </AdminContainer>
  );
}

export function WishesSkeleton() {
  return (
    <AdminContainer>
      <span className="sr-only" role="status">
        Loading wishes…
      </span>
      <HeaderSkeleton withAction />
      <StatSkeletons count={4} />
      <div className="mt-8 space-y-3">
        <Skeleton className="h-12 w-full max-w-lg rounded-xl" />
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-gold-500/25 bg-white p-4 shadow-card"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-11 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40 max-w-full" />
                <Skeleton className="h-4 w-28" />
              </div>
            </div>
            <SkeletonLines />
          </div>
        ))}
      </div>
    </AdminContainer>
  );
}

function SkeletonLines() {
  return (
    <div className="mt-4 space-y-2.5">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <AdminContainer width="narrow">
      <span className="sr-only" role="status">
        Loading settings…
      </span>
      <HeaderSkeleton />
      <div className="space-y-6">
        {[3, 4].map((fields) => (
          <div
            key={fields}
            className="space-y-5 rounded-2xl border border-gold-500/25 bg-white p-5 shadow-card sm:p-6"
          >
            <Skeleton className="h-6 w-48" />
            {Array.from({ length: fields }, (_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ))}
        <Skeleton className="h-12 w-full rounded-xl sm:w-40" />
      </div>
    </AdminContainer>
  );
}

export function PanelSkeleton() {
  return (
    <AdminContainer>
      <span className="sr-only" role="status">
        Loading…
      </span>
      <HeaderSkeleton />
      <div className="space-y-3">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    </AdminContainer>
  );
}
