"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { handleRovingKeyDown } from "./roving";
import { toneFocus, type Tone } from "./tone";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string>
  extends Omit<ComponentProps<"div">, "onChange" | "children" | "role"> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name of the group — required when there is no visible label. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  size?: "sm" | "md";
  /** Segments share the full width equally. */
  fullWidth?: boolean;
  tone?: Tone;
}

const TRACK: Record<Tone, string> = {
  brand: "border-gold-500/40 bg-ivory-200/70",
  inv: "border-inv-line bg-inv-ink/5",
};
const PILL: Record<Tone, string> = {
  brand: "bg-maroon-900 shadow-card",
  inv: "bg-inv-primary shadow-card",
};
const ACTIVE_TEXT: Record<Tone, string> = {
  brand: "text-ivory-50",
  inv: "text-inv-on-primary",
};
const IDLE_TEXT: Record<Tone, string> = {
  brand: "text-ink-700 hover:text-maroon-900",
  inv: "text-inv-ink hover:text-inv-primary",
};

/**
 * Pick-one control (`role="radiogroup"`). One segment is in the tab order;
 * arrow keys, Home and End move between segments.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  size = "md",
  fullWidth = false,
  tone = "brand",
  className,
  onKeyDown,
  ...props
}: SegmentedControlProps<T>) {
  const pillId = useId();
  const reduceMotion = useReducedMotion();
  const hasSelection = options.some((o) => o.value === value);
  const firstEnabled = options.find((o) => !o.disabled)?.value;

  return (
    <div
      role="radiogroup"
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) handleRovingKeyDown(event, '[role="radio"]');
      }}
      className={cn(
        "items-stretch gap-1 rounded-2xl border p-1",
        fullWidth ? "flex w-full" : "inline-flex max-w-full",
        TRACK[tone],
        className,
      )}
      {...props}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const tabbable = hasSelection ? selected : option.value === firstEnabled;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={tabbable ? 0 : -1}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative isolate inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-4 text-center font-semibold leading-[1.5] transition-colors duration-200 disabled:pointer-events-none disabled:opacity-45",
              size === "md" ? "min-h-11 text-base" : "min-h-10 text-[15px]",
              fullWidth && "flex-1",
              selected ? ACTIVE_TEXT[tone] : IDLE_TEXT[tone],
              toneFocus[tone],
            )}
          >
            {selected ? (
              <motion.span
                layoutId={pillId}
                aria-hidden="true"
                className={cn("absolute inset-0 -z-10 rounded-xl", PILL[tone])}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 520, damping: 40 }
                }
              />
            ) : null}
            {option.icon ? (
              <span aria-hidden="true" className="inline-flex shrink-0 [&>svg]:size-[1.15em]">
                {option.icon}
              </span>
            ) : null}
            <span className="min-w-0">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
