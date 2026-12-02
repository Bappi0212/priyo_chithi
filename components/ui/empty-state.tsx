import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toneLine, toneText, type Tone } from "./tone";

export interface EmptyStateProps extends Omit<ComponentProps<"div">, "title"> {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** A button or link. */
  action?: ReactNode;
  tone?: Tone;
  /** Less vertical padding, for use inside cards and tables. */
  compact?: boolean;
}

/** Friendly "nothing here yet" block. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  tone = "brand",
  compact = false,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-2xl border border-dashed px-6 text-center",
        toneLine[tone],
        compact ? "py-8" : "py-14",
        className,
      )}
      {...props}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className={cn(
            "mb-4 flex size-14 items-center justify-center rounded-full border [&>svg]:size-6",
            toneLine[tone],
            toneText.accent[tone],
            tone === "inv" ? "bg-inv-accent/10" : "bg-gold-50",
          )}
        >
          {icon}
        </span>
      ) : null}
      <p
        className={cn(
          "font-serif text-lg leading-[1.5] font-semibold",
          toneText.heading[tone],
        )}
      >
        {title}
      </p>
      {description ? (
        <p
          className={cn(
            "mt-1.5 max-w-sm text-base leading-[1.75]",
            toneText.muted[tone],
          )}
        >
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
