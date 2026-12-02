"use client";

import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useFieldControl } from "./field";
import {
  CONTROL_FRAME_BASE,
  controlFrame,
  controlFrameInvalid,
  controlPlaceholder,
  toneText,
  type Tone,
} from "./tone";

export interface InputProps
  extends Omit<ComponentProps<"input">, "size" | "prefix"> {
  tone?: Tone;
  /** Force the invalid look (a surrounding `Field` with an `error` does this for you). */
  invalid?: boolean;
  /** `md` = 48px, `sm` = 44px (dense tables and inline captions). */
  inputSize?: "sm" | "md";
  /** Icon or short text rendered inside the frame, before the value. */
  leading?: ReactNode;
  /** Icon, unit or button rendered inside the frame, after the value. */
  trailing?: ReactNode;
  /** Class for the outer frame (`className` goes to the `<input>` itself). */
  frameClassName?: string;
}

/**
 * Single-line text input. The frame owns the border and focus ring so
 * `leading` / `trailing` adornments sit inside it. The font size never drops
 * below 16px, which keeps iOS from zooming on focus.
 */
export function Input({
  tone,
  invalid,
  inputSize = "md",
  leading,
  trailing,
  frameClassName,
  className,
  id,
  required,
  disabled,
  type = "text",
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) {
  const control = useFieldControl({
    id,
    required,
    tone,
    invalid,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
  });

  // A click on the frame or an adornment should land in the input.
  const focusInput = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("button, a, input")) {
      return;
    }
    event.currentTarget.querySelector("input")?.focus();
  };

  return (
    <div
      onClick={focusInput}
      className={cn(
        "flex w-full min-w-0 cursor-text items-center",
        CONTROL_FRAME_BASE,
        inputSize === "md" ? "min-h-12" : "min-h-11",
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
            "flex shrink-0 items-center ps-3.5 text-base [&>svg]:size-5",
            toneText.muted[control.tone],
          )}
        >
          {leading}
        </span>
      ) : null}
      <input
        id={control.id}
        type={type}
        required={control.required}
        disabled={disabled}
        aria-invalid={control.invalid || undefined}
        aria-describedby={control.describedBy}
        className={cn(
          "h-full min-w-0 flex-1 self-stretch rounded-xl bg-transparent text-base leading-[1.6] outline-hidden [&::-webkit-date-and-time-value]:text-start",
          inputSize === "md" ? "py-2.5" : "py-2",
          leading ? "ps-2.5" : "ps-4",
          trailing ? "pe-2.5" : "pe-4",
          controlPlaceholder[control.tone],
          className,
        )}
        {...props}
      />
      {trailing ? (
        <span
          className={cn(
            "flex shrink-0 items-center pe-2 text-base [&>svg]:me-1.5 [&>svg]:size-5",
            toneText.muted[control.tone],
          )}
        >
          {trailing}
        </span>
      ) : null}
    </div>
  );
}
