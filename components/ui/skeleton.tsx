import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { Tone } from "./tone";

export interface SkeletonProps extends Omit<ComponentProps<"div">, "children"> {
  tone?: Tone;
}

const FILL: Record<Tone, string> = {
  brand: "bg-ink-400/15",
  inv: "bg-inv-ink/10",
};

/** Loading placeholder block — size it with `className` (`h-4 w-40`, `aspect-[3/4]`…). */
export function Skeleton({ tone = "brand", className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg", FILL[tone], className)}
      {...props}
    />
  );
}

export interface SkeletonTextProps extends Omit<ComponentProps<"div">, "children"> {
  lines?: number;
  tone?: Tone;
}

/** A paragraph's worth of skeleton lines; the last one is shorter. */
export function SkeletonText({
  lines = 3,
  tone = "brand",
  className,
  ...props
}: SkeletonTextProps) {
  return (
    <div aria-hidden="true" className={cn("space-y-2.5", className)} {...props}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          tone={tone}
          className={cn("h-4", i === lines - 1 && lines > 1 ? "w-2/3" : "w-full")}
        />
      ))}
    </div>
  );
}
