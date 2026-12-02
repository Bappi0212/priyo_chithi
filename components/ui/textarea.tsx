"use client";

import { useState, type ChangeEvent, type ComponentProps } from "react";
import { toBnDigits } from "@/lib/bn";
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

export interface TextareaProps extends ComponentProps<"textarea"> {
  tone?: Tone;
  /** Force the invalid look (a surrounding `Field` with an `error` does this for you). */
  invalid?: boolean;
  /**
   * Show a live character counter (`১২/৫০০`). Needs `maxLength` to show the
   * limit; digits are Bengali when `lang="bn"`.
   */
  showCount?: boolean;
  /** Grow with the content instead of scrolling (where the browser supports it). */
  autoGrow?: boolean;
  /** Class for the outer frame (`className` goes to the `<textarea>` itself). */
  frameClassName?: string;
}

/** Multi-line text input with an optional character counter. */
export function Textarea({
  tone,
  invalid,
  showCount = false,
  autoGrow = false,
  frameClassName,
  className,
  id,
  required,
  disabled,
  rows = 4,
  lang,
  maxLength,
  value,
  defaultValue,
  onChange,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: TextareaProps) {
  const control = useFieldControl({
    id,
    required,
    tone,
    invalid,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
  });

  // Uncontrolled usage still needs a length for the counter.
  const [uncontrolledLength, setUncontrolledLength] = useState(
    () => String(defaultValue ?? "").length,
  );
  const length = value !== undefined ? String(value).length : uncontrolledLength;

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    if (value === undefined) setUncontrolledLength(event.target.value.length);
    onChange?.(event);
  };

  const digits = (n: number) => (lang === "bn" ? toBnDigits(n) : String(n));
  const nearLimit = maxLength !== undefined && length >= maxLength * 0.9;
  const atLimit = maxLength !== undefined && length >= maxLength;

  return (
    <div
      className={cn(
        "relative flex w-full min-w-0 flex-col",
        CONTROL_FRAME_BASE,
        control.invalid
          ? controlFrameInvalid[control.tone]
          : controlFrame[control.tone],
        disabled && "pointer-events-none opacity-60",
        frameClassName,
      )}
    >
      <textarea
        id={control.id}
        rows={rows}
        lang={lang}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        required={control.required}
        disabled={disabled}
        aria-invalid={control.invalid || undefined}
        aria-describedby={control.describedBy}
        onChange={handleChange}
        className={cn(
          "block w-full min-w-0 rounded-xl bg-transparent px-4 pt-3 text-base leading-[1.75] outline-hidden",
          showCount ? "pb-1" : "pb-3",
          autoGrow ? "field-sizing-content max-h-[60dvh] resize-none" : "resize-y",
          controlPlaceholder[control.tone],
          className,
        )}
        {...props}
      />
      {showCount ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none flex justify-end px-4 pb-2 text-sm leading-[1.6] tabular-nums",
            atLimit
              ? toneText.danger[control.tone]
              : nearLimit
                ? toneText.warning[control.tone]
                : toneText.muted[control.tone],
          )}
        >
          {digits(length)}
          {maxLength !== undefined ? `/${digits(maxLength)}` : null}
        </div>
      ) : null}
      {showCount && maxLength !== undefined ? (
        <span className="sr-only" aria-live="polite">
          {atLimit
            ? lang === "bn"
              ? `সর্বোচ্চ ${digits(maxLength)} অক্ষর লেখা যাবে — সীমা পূর্ণ হয়েছে।`
              : `Character limit of ${maxLength} reached.`
            : ""}
        </span>
      ) : null}
    </div>
  );
}
