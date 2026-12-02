"use client";

import { ChevronDown } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useFieldControl } from "./field";
import {
  CONTROL_FRAME_BASE,
  controlFrame,
  controlFrameInvalid,
  toneText,
  type Tone,
} from "./tone";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<ComponentProps<"select">, "size"> {
  tone?: Tone;
  /** Force the invalid look (a surrounding `Field` with an `error` does this for you). */
  invalid?: boolean;
  /** `md` = 48px, `sm` = 44px. */
  selectSize?: "sm" | "md";
  /** Convenience list. `<option>` children work too and are rendered after it. */
  options?: readonly SelectOption[];
  /** Adds a disabled first option with an empty value. */
  placeholder?: string;
  /** Icon rendered inside the frame, before the value. */
  leading?: ReactNode;
  /** Class for the outer frame (`className` goes to the `<select>` itself). */
  frameClassName?: string;
}

/** Native `<select>` in the kit's frame — the platform picker is the best one on phones. */
export function Select({
  tone,
  invalid,
  selectSize = "md",
  options,
  placeholder,
  leading,
  frameClassName,
  className,
  id,
  required,
  disabled,
  children,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: SelectProps) {
  const control = useFieldControl({
    id,
    required,
    tone,
    invalid,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
  });

  return (
    <div
      className={cn(
        "relative flex w-full min-w-0 items-center",
        CONTROL_FRAME_BASE,
        selectSize === "md" ? "min-h-12" : "min-h-11",
        control.invalid
          ? controlFrameInvalid[control.tone]
          : controlFrame[control.tone],
        disabled && "pointer-events-none opacity-60",
        frameClassName,
      )}
    >
      {leading ? (
        <span
          className={cn(
            "pointer-events-none absolute inset-y-0 start-3.5 flex items-center [&>svg]:size-5",
            toneText.muted[control.tone],
          )}
        >
          {leading}
        </span>
      ) : null}
      <select
        id={control.id}
        required={control.required}
        disabled={disabled}
        aria-invalid={control.invalid || undefined}
        aria-describedby={control.describedBy}
        className={cn(
          "h-full min-w-0 flex-1 cursor-pointer appearance-none self-stretch truncate rounded-xl bg-transparent pe-11 text-base leading-[1.6] outline-hidden",
          selectSize === "md" ? "py-2.5" : "py-2",
          leading ? "ps-11" : "ps-4",
          control.tone === "inv"
            ? "[&>option]:bg-inv-surface [&>option]:text-inv-ink"
            : "[&>option]:bg-ivory-50 [&>option]:text-ink-900",
          className,
        )}
        {...props}
      >
        {placeholder !== undefined ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options?.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute end-3.5 size-5",
          toneText.accent[control.tone],
        )}
      />
    </div>
  );
}
