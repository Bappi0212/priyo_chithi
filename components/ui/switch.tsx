"use client";

import type { ChangeEvent, ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useFieldControl } from "./field";
import { toneFocus, toneText, type Tone } from "./tone";

export interface SwitchProps
  extends Omit<ComponentProps<"input">, "type" | "size" | "role"> {
  /** Text beside the switch. Without it, give the switch an `aria-label`. */
  label?: ReactNode;
  /** Secondary line under the label. */
  description?: ReactNode;
  /** Where the text sits relative to the switch. Default `"start"` (settings-row layout). */
  labelPosition?: "start" | "end";
  tone?: Tone;
  /** Convenience alternative to `onChange`. */
  onCheckedChange?: (checked: boolean) => void;
}

const TRACK: Record<Tone, string> = {
  brand:
    "bg-ink-400/55 before:bg-white not-checked:hover:bg-ink-400/70 checked:bg-maroon-900",
  inv: "bg-inv-muted/45 before:bg-inv-surface not-checked:hover:bg-inv-muted/60 checked:bg-inv-primary checked:before:bg-inv-on-primary",
};

/**
 * On/off toggle: a native checkbox exposed as `role="switch"`, so it is
 * keyboard-operable, form-friendly and works controlled or uncontrolled.
 */
export function Switch({
  label,
  description,
  labelPosition = "start",
  tone,
  onCheckedChange,
  onChange,
  className,
  id,
  required,
  disabled,
  "aria-describedby": ariaDescribedBy,
  ...props
}: SwitchProps) {
  const control = useFieldControl({
    id,
    required,
    tone,
    "aria-describedby": ariaDescribedBy,
  });

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    onCheckedChange?.(event.target.checked);
  };

  const input = (
    <input
      id={control.id}
      type="checkbox"
      role="switch"
      required={control.required}
      disabled={disabled}
      aria-describedby={control.describedBy}
      onChange={handleChange}
      className={cn(
        "relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full transition-colors duration-200 ease-luxe",
        "before:absolute before:start-0.5 before:top-0.5 before:size-6 before:rounded-full before:shadow-[0_1px_3px_rgb(0_0_0/0.28)] before:transition-transform before:duration-200 before:ease-luxe before:content-[''] checked:before:translate-x-5",
        "after:absolute after:-inset-2 after:content-['']",
        "disabled:cursor-not-allowed disabled:opacity-50",
        TRACK[control.tone],
        toneFocus[control.tone],
        label ? undefined : className,
      )}
      {...props}
    />
  );

  if (!label) return input;

  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-4 py-1.5 has-[:disabled]:cursor-not-allowed",
        labelPosition === "start" ? "justify-between" : "flex-row-reverse justify-end",
        className,
      )}
    >
      <span className="min-w-0">
        <span
          className={cn(
            "block text-base leading-[1.6] font-medium",
            toneText.strong[control.tone],
          )}
        >
          {label}
        </span>
        {description ? (
          <span
            className={cn(
              "mt-0.5 block text-[15px] leading-[1.65]",
              toneText.muted[control.tone],
            )}
          >
            {description}
          </span>
        ) : null}
      </span>
      {input}
    </label>
  );
}
