"use client";

import { Check } from "lucide-react";
import type { ChangeEvent, ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useFieldControl } from "./field";
import { toneFocus, toneText, type Tone } from "./tone";

export interface CheckboxProps
  extends Omit<ComponentProps<"input">, "type" | "size"> {
  /** Text beside the box. Without it, give the checkbox an `aria-label`. */
  label?: ReactNode;
  /** Secondary line under the label. */
  description?: ReactNode;
  tone?: Tone;
  invalid?: boolean;
  /** Convenience alternative to `onChange`. */
  onCheckedChange?: (checked: boolean) => void;
}

const BOX: Record<Tone, string> = {
  brand:
    "border-gold-600/70 bg-ivory-50 not-checked:hover:border-gold-600 checked:border-maroon-900 checked:bg-maroon-900",
  inv: "border-inv-accent/70 bg-inv-surface not-checked:hover:border-inv-accent checked:border-inv-primary checked:bg-inv-primary",
};

const BOX_INVALID: Record<Tone, string> = {
  brand: "border-red-600 bg-ivory-50 checked:border-maroon-900 checked:bg-maroon-900",
  inv: "border-[color:color-mix(in_oklab,#dc2626_70%,var(--inv-ink))] bg-inv-surface checked:border-inv-primary checked:bg-inv-primary",
};

const MARK: Record<Tone, string> = {
  brand: "text-ivory-50",
  inv: "text-inv-on-primary",
};

/** Native checkbox with the kit's look. Works controlled or uncontrolled, inside forms. */
export function Checkbox({
  label,
  description,
  tone,
  invalid,
  onCheckedChange,
  onChange,
  className,
  id,
  required,
  disabled,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...props
}: CheckboxProps) {
  const control = useFieldControl({
    id,
    required,
    tone,
    invalid,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
  });

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event);
    onCheckedChange?.(event.target.checked);
  };

  const box = (
    <span className="relative inline-flex size-[22px] shrink-0">
      <input
        id={control.id}
        type="checkbox"
        required={control.required}
        disabled={disabled}
        aria-invalid={control.invalid || undefined}
        aria-describedby={control.describedBy}
        onChange={handleChange}
        className={cn(
          "peer size-full cursor-pointer appearance-none rounded-md border-[1.5px] transition-colors duration-200 ease-luxe after:absolute after:-inset-[11px] after:content-[''] disabled:cursor-not-allowed disabled:opacity-50",
          control.invalid ? BOX_INVALID[control.tone] : BOX[control.tone],
          toneFocus[control.tone],
          label ? undefined : className,
        )}
        {...props}
      />
      <Check
        aria-hidden="true"
        strokeWidth={3}
        className={cn(
          "pointer-events-none absolute inset-0 m-auto size-3.5 scale-50 opacity-0 transition-[opacity,transform] duration-200 ease-luxe peer-checked:scale-100 peer-checked:opacity-100",
          MARK[control.tone],
        )}
      />
    </span>
  );

  if (!label) return box;

  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-start gap-3 py-2.5 has-[:disabled]:cursor-not-allowed",
        className,
      )}
    >
      <span className="flex h-[1.6em] items-center text-base">{box}</span>
      <span className="min-w-0">
        <span
          className={cn(
            "block text-base leading-[1.6]",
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
    </label>
  );
}
