"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { handleRovingKeyDown } from "./roving";
import { toneFocus, toneLine, type Tone } from "./tone";

export interface TabItem<T extends string = string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  /** Small count or status shown after the label. */
  badge?: ReactNode;
  disabled?: boolean;
  /** Rendered in the tab panel while this tab is selected. */
  content?: ReactNode;
}

export interface TabsProps<T extends string = string>
  extends Omit<ComponentProps<"div">, "onChange" | "children"> {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  tone?: Tone;
  /** Tabs share the width equally instead of scrolling. */
  fullWidth?: boolean;
  /** Class for the `tablist` row. */
  listClassName?: string;
  /** Class for the panel. */
  panelClassName?: string;
}

const ACTIVE: Record<Tone, string> = {
  brand: "text-maroon-900",
  inv: "text-inv-primary-deep",
};
const IDLE: Record<Tone, string> = {
  brand: "text-ink-600 hover:text-maroon-900",
  inv: "text-inv-muted hover:text-inv-ink",
};
const BAR: Record<Tone, string> = {
  brand: "bg-gold-500",
  inv: "bg-inv-accent",
};

/**
 * Underlined tab row with panels (`role="tablist"`). Arrow keys, Home and End
 * move between tabs; only the selected tab is in the tab order.
 */
export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  tone = "brand",
  fullWidth = false,
  listClassName,
  panelClassName,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: TabsProps<T>) {
  const baseId = useId();
  const reduceMotion = useReducedMotion();
  const selectedItem = items.find((item) => item.value === value);
  const tabId = (v: string) => `${baseId}-tab-${v}`;
  const panelId = (v: string) => `${baseId}-panel-${v}`;

  return (
    <div className={className} {...props}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onKeyDown={(event) => handleRovingKeyDown(event, '[role="tab"]')}
        className={cn(
          "scrollbar-none flex overflow-x-auto border-b",
          toneLine[tone],
          listClassName,
        )}
      >
        {items.map((item) => {
          const selected = item.value === value;
          return (
            <button
              key={item.value}
              id={tabId(item.value)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(item.value)}
              tabIndex={selected ? 0 : -1}
              disabled={item.disabled}
              onClick={() => onChange(item.value)}
              className={cn(
                "relative inline-flex min-h-12 shrink-0 items-center justify-center gap-2 px-4 text-base leading-[1.5] font-semibold whitespace-nowrap transition-colors duration-200 disabled:pointer-events-none disabled:opacity-45",
                fullWidth && "flex-1",
                selected ? ACTIVE[tone] : IDLE[tone],
                toneFocus[tone],
              )}
            >
              {item.icon ? (
                <span aria-hidden="true" className="inline-flex [&>svg]:size-[1.15em]">
                  {item.icon}
                </span>
              ) : null}
              {item.label}
              {item.badge ? (
                <span className="inline-flex min-w-6 justify-center rounded-full bg-current/10 px-1.5 text-sm leading-[1.6]">
                  {item.badge}
                </span>
              ) : null}
              {selected ? (
                <motion.span
                  layoutId={`${baseId}-bar`}
                  aria-hidden="true"
                  className={cn("absolute inset-x-2 -bottom-px h-0.5 rounded-full", BAR[tone])}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 520, damping: 42 }
                  }
                />
              ) : null}
            </button>
          );
        })}
      </div>
      {selectedItem?.content !== undefined ? (
        <div
          role="tabpanel"
          id={panelId(selectedItem.value)}
          aria-labelledby={tabId(selectedItem.value)}
          tabIndex={0}
          className={cn("pt-5", panelClassName)}
        >
          {selectedItem.content}
        </div>
      ) : null}
    </div>
  );
}
