import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const SIZES = { sm: 16, md: 20, lg: 28 } as const;

export type SpinnerSize = keyof typeof SIZES;

export interface SpinnerProps
  extends Omit<ComponentProps<"span">, "children"> {
  /** A preset, or any CSS length (e.g. `"1.15em"` to follow the text size). */
  size?: SpinnerSize | number | string;
  /**
   * Accessible text. When set the spinner is announced as a status; without
   * it the spinner is decorative (the parent carries `aria-busy` or a label).
   */
  label?: string;
}

/** Indeterminate progress ring. Inherits `currentColor`. */
export function Spinner({
  size = "md",
  label,
  className,
  style,
  ...props
}: SpinnerProps) {
  const dimension =
    typeof size === "string" && size in SIZES
      ? SIZES[size as SpinnerSize]
      : size;

  return (
    <span
      role={label ? "status" : undefined}
      aria-hidden={label ? undefined : true}
      className={cn("inline-flex shrink-0", className)}
      style={{ width: dimension, height: dimension, ...style }}
      {...props}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="size-full animate-spin"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx="12"
          cy="12"
          r="9.25"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="2.5"
        />
        <path
          d="M21.25 12A9.25 9.25 0 0 0 12 2.75"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
