import { Skeleton } from "@/components/ui";

/** Static-shell fallback shaped like the studio: top bar, form cards and the phone frame. */
export function StudioSkeleton({ label }: { label: string }) {
  return (
    <div>
      <span className="sr-only" role="status">
        {label}
      </span>
      <div className="-mx-4 -mt-6 mb-5 border-b border-gold-500/30 bg-ivory-50/95 px-4 sm:-mx-6 sm:px-6 lg:-mx-10 lg:-mt-10 lg:mb-8 lg:px-10">
        <div className="flex min-h-16 items-center gap-3 py-2.5">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-52 max-w-full" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-11 w-24 shrink-0 rounded-xl" />
        </div>
        <div className="pb-3 lg:hidden">
          <Skeleton className="h-12 w-full rounded-2xl" />
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_23rem] xl:gap-10">
        <div className="space-y-4">
          <div className="rounded-2xl border border-gold-500/30 bg-white p-4 shadow-card sm:p-5">
            <Skeleton className="mb-4 h-6 w-36" />
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-28 rounded-2xl sm:h-32" />
              ))}
            </div>
            <Skeleton className="mt-6 mb-4 h-6 w-32" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-44 rounded-2xl" />
              <Skeleton className="hidden h-44 rounded-2xl sm:block" />
            </div>
          </div>
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-2xl border border-gold-500/30 bg-white p-4 shadow-card"
            >
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-44 max-w-full" />
                <Skeleton className="h-4 w-28" />
              </div>
            </div>
          ))}
        </div>
        <div className="hidden lg:block">
          <Skeleton className="mb-3 h-11 w-full rounded-xl" />
          <Skeleton className="mx-auto aspect-[412/802] w-full rounded-[3rem]" />
        </div>
      </div>
    </div>
  );
}
