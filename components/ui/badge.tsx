import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toneText, type Tone } from "./tone";

export type BadgeTone =
  | "neutral"
  | "maroon"
  | "gold"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface BadgeProps extends ComponentProps<"span"> {
  /** Meaning of the badge (not to be confused with `colorTone`). */
  tone?: BadgeTone;
  /** `"inv"` re-skins the badge with the invitation theme tokens. */
  colorTone?: Tone;
  icon?: ReactNode;
  /** Small coloured dot before the label. */
  dot?: boolean;
}

const STATUS_INV = {
  success: "bg-emerald-600/12 ring-emerald-600/25",
  warning: "bg-amber-500/15 ring-amber-600/30",
  danger: "bg-red-600/12 ring-red-600/25",
  info: "bg-sky-600/12 ring-sky-600/25",
} as const;

const TONES: Record<Tone, Record<BadgeTone, string>> = {
  brand: {
    neutral: "bg-ink-400/15 text-ink-700 ring-ink-400/30",
    maroon: "bg-maroon-900/10 text-maroon-900 ring-maroon-900/15",
    gold: "bg-gold-300/30 text-gold-900 ring-gold-500/40",
    success: "bg-emerald-600/10 text-emerald-800 ring-emerald-600/25",
    warning: "bg-amber-500/15 text-amber-900 ring-amber-600/30",
    danger: "bg-red-600/10 text-red-800 ring-red-600/25",
    info: "bg-sky-600/10 text-sky-900 ring-sky-600/25",
  },
  inv: {
    neutral: "bg-inv-ink/5 text-inv-ink ring-inv-line",
    maroon: "bg-inv-primary/12 text-inv-primary-deep ring-inv-primary/25",
    gold: "bg-inv-accent/20 text-inv-ink ring-inv-accent/50",
    success: `${STATUS_INV.success} ${toneText.success.inv}`,
    warning: `${STATUS_INV.warning} ${toneText.warning.inv}`,
    danger: `${STATUS_INV.danger} ${toneText.danger.inv}`,
    info: `${STATUS_INV.info} text-inv-ink`,
  },
};

const DOTS: Record<BadgeTone, string> = {
  neutral: "bg-ink-400",
  maroon: "bg-maroon-700",
  gold: "bg-gold-500",
  success: "bg-emerald-600",
  warning: "bg-amber-500",
  danger: "bg-red-600",
  info: "bg-sky-600",
};

/** Compact status label. */
export function Badge({
  tone = "neutral",
  colorTone = "brand",
  icon,
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm leading-[1.6] font-semibold whitespace-nowrap ring-1 ring-inset",
        TONES[colorTone][tone],
        className,
      )}
      {...props}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", DOTS[tone])}
        />
      ) : null}
      {icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 [&>svg]:size-4">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
