import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Centred content column shared by the admin pages. */
export function AdminContainer({
  children,
  width = "wide",
  className,
}: {
  children: ReactNode;
  width?: "wide" | "narrow";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full",
        width === "wide" ? "max-w-6xl" : "max-w-3xl",
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface AdminPageHeaderProps {
  title: ReactNode;
  /** Bengali companion shown beside the English title. */
  titleBn?: ReactNode;
  description?: ReactNode;
  /** Breadcrumb / back link rendered above the title. */
  back?: ReactNode;
  actions?: ReactNode;
}

/** Title block with a gold hairline, used at the top of every admin page. */
export function AdminPageHeader({
  title,
  titleBn,
  description,
  back,
  actions,
}: AdminPageHeaderProps) {
  return (
    <header className="mb-6 border-b border-gold-500/30 pb-5 sm:mb-8">
      {back ? <div className="mb-3">{back}</div> : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl leading-[1.45] font-semibold text-maroon-900 sm:text-3xl">
            {title}
            {titleBn ? (
              <span className="ms-3 text-lg font-medium text-gold-700 sm:text-xl">
                {titleBn}
              </span>
            ) : null}
          </h1>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-base leading-[1.75] text-ink-600">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
    </header>
  );
}
