"use client";

import { Minus, Plus } from "lucide-react";
import type { KeyboardEvent } from "react";
import { toBnDigits } from "@/lib/bn";
import { clamp, cn } from "@/lib/utils";
import { useFieldControl } from "./field";
import { toneFocus, toneLine, toneText, type Tone } from "./tone";

export interface NumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Show the value in Bengali digits. */
  bn?: boolean;
  /** Text after the number, e.g. "জন" or "টি". */
  unit?: string;
  id?: string;
  disabled?: boolean;
  tone?: Tone;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Labels for the two buttons. */
  decrementLabel?: string;
  incrementLabel?: string;
}

const BUTTON: Record<Tone, string> = {
  brand:
    "text-maroon-900 hover:bg-gold-100 active:bg-gold-200",
  inv: "text-inv-primary hover:bg-inv-primary/10 active:bg-inv-primary/15",
};

/**
 * `−  value  +` control for small counts (guests, candles). The value is an
 * ARIA spinbutton: ArrowUp/Down, PageUp/Down, Home and End work on it.
 */
export function NumberStepper({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  bn = false,
  unit,
  id,
  disabled = false,
  tone,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  decrementLabel = "কমান",
  incrementLabel = "বাড়ান",
}: NumberStepperProps) {
  const control = useFieldControl({
    id,
    tone,
    "aria-describedby": ariaDescribedBy,
  });
  const t = control.tone;
  const display = bn ? toBnDigits(value) : String(value);
  const set = (next: number) => {
    const clamped = clamp(next, min, max);
    if (clamped !== value) onChange(clamped);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const actions: Record<string, number> = {
      ArrowUp: value + step,
      ArrowRight: value + step,
      ArrowDown: value - step,
      ArrowLeft: value - step,
      PageUp: value + step * 5,
      PageDown: value - step * 5,
      Home: min,
      End: max,
    };
    const next = actions[event.key];
    if (next === undefined || !Number.isFinite(next)) return;
    event.preventDefault();
    set(next);
  };

  return (
    <div
      className={cn(
        "inline-flex items-center self-start rounded-xl border",
        t === "brand" ? "border-ivory-400 bg-ivory-50" : "border-inv-line bg-inv-surface",
        disabled && "pointer-events-none opacity-60",
        className,
      )}
    >
      <button
        type="button"
        aria-label={decrementLabel}
        disabled={disabled || value <= min}
        onClick={() => set(value - step)}
        className={cn(
          "inline-flex size-12 items-center justify-center rounded-s-xl transition-colors disabled:opacity-35",
          BUTTON[t],
          toneFocus[t],
        )}
      >
        <Minus aria-hidden="true" className="size-5" />
      </button>
      <div
        id={control.id}
        role="spinbutton"
        tabIndex={disabled ? -1 : 0}
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max === Number.MAX_SAFE_INTEGER ? undefined : max}
        aria-valuetext={unit ? `${display} ${unit}` : display}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : control.labelId)}
        aria-describedby={control.describedBy}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex min-h-12 min-w-16 items-center justify-center gap-1 self-stretch border-x px-3 text-center text-lg leading-[1.6] font-semibold tabular-nums outline-hidden",
          toneLine[t],
          toneText.strong[t],
          t === "inv" ? "focus-visible:bg-inv-accent/10" : "focus-visible:bg-gold-50",
        )}
      >
        {display}
        {unit ? (
          <span className={cn("text-[15px] font-normal", toneText.muted[t])}>{unit}</span>
        ) : null}
      </div>
      <button
        type="button"
        aria-label={incrementLabel}
        disabled={disabled || value >= max}
        onClick={() => set(value + step)}
        className={cn(
          "inline-flex size-12 items-center justify-center rounded-e-xl transition-colors disabled:opacity-35",
          BUTTON[t],
          toneFocus[t],
        )}
      >
        <Plus aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
