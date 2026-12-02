import {
  cloneElement,
  isValidElement,
  useId,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import type { Tone } from "./tone";

export interface TooltipProps extends Omit<ComponentProps<"span">, "content"> {
  content: ReactNode;
  /** The trigger. Pass a single focusable element so keyboard users get the tip too. */
  children: ReactNode;
  side?: "top" | "bottom";
  tone?: Tone;
}

const BUBBLE: Record<Tone, string> = {
  brand: "bg-maroon-950 text-ivory-50",
  inv: "bg-inv-ink text-inv-base",
};

/**
 * Pure-CSS tooltip: shown on hover and keyboard focus of the trigger, linked
 * with `aria-describedby`. For anything more than a short label, use a Dialog.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  tone = "brand",
  className,
  ...props
}: TooltipProps) {
  const id = useId();
  const trigger = isValidElement<{ "aria-describedby"?: string }>(children)
    ? cloneElement(children as ReactElement<{ "aria-describedby"?: string }>, {
        "aria-describedby": id,
      })
    : children;

  return (
    <span className={cn("group/tip relative inline-flex", className)} {...props}>
      {trigger}
      <span
        id={id}
        role="tooltip"
        className={cn(
          "pointer-events-none absolute start-1/2 z-40 w-max max-w-[16rem] -translate-x-1/2 rounded-lg px-3 py-1.5 text-[15px] leading-[1.6] font-medium opacity-0 shadow-card transition-opacity duration-150 group-focus-within/tip:opacity-100 group-hover/tip:opacity-100",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
          BUBBLE[tone],
        )}
      >
        {content}
      </span>
    </span>
  );
}
