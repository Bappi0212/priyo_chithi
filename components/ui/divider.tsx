import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toneLine, toneText, type Tone } from "./tone";

export interface DividerProps extends Omit<ComponentProps<"div">, "children"> {
  tone?: Tone;
  orientation?: "horizontal" | "vertical";
  /** Text shown in the middle of a horizontal divider. */
  label?: ReactNode;
  /** A small gold diamond in the middle instead of a label. */
  ornament?: boolean;
}

/** Thin hairline, optionally with a label or a diamond ornament. */
export function Divider({
  tone = "brand",
  orientation = "horizontal",
  label,
  ornament = false,
  className,
  ...props
}: DividerProps) {
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn("w-px self-stretch border-s", toneLine[tone], className)}
        {...props}
      />
    );
  }

  if (!label && !ornament) {
    return (
      <div
        role="separator"
        className={cn("h-px w-full border-t", toneLine[tone], className)}
        {...props}
      />
    );
  }

  return (
    <div
      role="separator"
      className={cn("flex w-full items-center gap-3", className)}
      {...props}
    >
      <span className={cn("h-px flex-1 border-t", toneLine[tone])} />
      {label ? (
        <span className={cn("text-[15px] leading-[1.6]", toneText.muted[tone])}>
          {label}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={cn("size-1.5 rotate-45 border", toneLine[tone], tone === "inv" ? "bg-inv-accent" : "bg-gold-500")}
        />
      )}
      <span className={cn("h-px flex-1 border-t", toneLine[tone])} />
    </div>
  );
}
