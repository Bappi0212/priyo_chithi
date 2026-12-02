"use client";

import {
  createContext,
  use,
  useId,
  type ComponentProps,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { toneText, type Tone } from "./tone";

/** What a `Field` hands to the control it wraps. */
export interface FieldControlProps {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
  required: boolean | undefined;
}

interface FieldContextValue extends FieldControlProps {
  tone: Tone;
  /** Id of the visible label — group controls reference it with `aria-labelledby`. */
  labelId: string | undefined;
}

const FieldContext = createContext<FieldContextValue | null>(null);

interface ControlOwnProps {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: ComponentProps<"input">["aria-invalid"];
  required?: boolean;
  tone?: Tone;
  invalid?: boolean;
}

export interface ResolvedControl {
  id: string | undefined;
  /** Id of the surrounding `Field`'s label, for controls that are not labelable elements. */
  labelId: string | undefined;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean | undefined;
  tone: Tone;
}

/**
 * Used by `Input`, `Textarea`, `Select`, `NumberStepper`… to pick up the id,
 * description, validity, required flag and tone of the surrounding `Field`.
 * Props set directly on the control always win.
 */
export function useFieldControl(own: ControlOwnProps): ResolvedControl {
  const field = use(FieldContext);
  const describedBy =
    [own["aria-describedby"], field?.["aria-describedby"]]
      .filter(Boolean)
      .join(" ") || undefined;
  const ownInvalid = own["aria-invalid"];

  return {
    id: own.id ?? field?.id,
    labelId: field?.labelId,
    describedBy,
    invalid:
      own.invalid ??
      (ownInvalid !== undefined
        ? ownInvalid !== false && ownInvalid !== "false"
        : Boolean(field?.["aria-invalid"])),
    required: own.required ?? field?.required,
    tone: own.tone ?? field?.tone ?? "brand",
  };
}

export interface FieldProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  label?: ReactNode;
  /** Helper text under the control. */
  hint?: ReactNode;
  /** Validation message. Any truthy value marks the control invalid. */
  error?: ReactNode;
  /** Adds the required mark and sets `required` on the control. */
  required?: boolean;
  /** Small text after the label, e.g. "ঐচ্ছিক". */
  optionalText?: ReactNode;
  /** Keep the label for assistive technology but hide it visually. */
  hideLabel?: boolean;
  /** Content aligned to the end of the label row (a link, a counter…). */
  labelAction?: ReactNode;
  /** Use a specific control id instead of a generated one. */
  htmlFor?: string;
  tone?: Tone;
  /**
   * The control. `Input`, `Textarea`, `Select`, `NumberStepper`, `Checkbox`
   * and `Switch` wire themselves up automatically; for anything else pass a
   * function and spread the props it receives onto your control.
   */
  children: ReactNode | ((control: FieldControlProps) => ReactNode);
}

/**
 * Label + control + hint + error, with `htmlFor`, `aria-describedby`,
 * `aria-invalid` and `required` connected for you.
 *
 * ```tsx
 * <Field label="আপনার নাম" hint="যে নামে সবাই আপনাকে চেনে" error={errors.name} required>
 *   <Input value={name} onChange={(e) => setName(e.target.value)} />
 * </Field>
 * ```
 */
export function Field({
  label,
  hint,
  error,
  required,
  optionalText,
  hideLabel = false,
  labelAction,
  htmlFor,
  tone = "brand",
  className,
  children,
  ...props
}: FieldProps) {
  const generatedId = useId();
  const id = htmlFor ?? generatedId;
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const hasError = Boolean(error);
  const hasHint = hint !== undefined && hint !== null && hint !== false;

  const control: FieldControlProps = {
    id,
    "aria-describedby":
      [hasHint ? hintId : null, hasError ? errorId : null]
        .filter(Boolean)
        .join(" ") || undefined,
    "aria-invalid": hasError ? true : undefined,
    required: required || undefined,
  };

  return (
    <div className={cn("flex min-w-0 flex-col", className)} {...props}>
      {label ? (
        <div
          className={cn(
            "mb-1.5 flex items-end justify-between gap-3",
            hideLabel && !labelAction && "sr-only",
          )}
        >
          <label
            id={labelId}
            htmlFor={id}
            className={cn(
              "text-[15px] leading-[1.6] font-semibold",
              toneText.label[tone],
              hideLabel && "sr-only",
            )}
          >
            {label}
            {required ? (
              <span
                aria-hidden="true"
                className={cn("ms-1", toneText.danger[tone])}
              >
                *
              </span>
            ) : null}
            {optionalText ? (
              <span
                className={cn("ms-1.5 font-normal", toneText.muted[tone])}
              >
                ({optionalText})
              </span>
            ) : null}
          </label>
          {labelAction ? (
            <div className={cn("shrink-0 text-[15px]", toneText.muted[tone])}>
              {labelAction}
            </div>
          ) : null}
        </div>
      ) : null}

      <FieldContext
        value={{ ...control, tone, labelId: label ? labelId : undefined }}
      >
        {typeof children === "function" ? children(control) : children}
      </FieldContext>

      {hasHint ? (
        <p
          id={hintId}
          className={cn("mt-1.5 text-[15px] leading-[1.65]", toneText.muted[tone])}
        >
          {hint}
        </p>
      ) : null}

      {/* Always present so a message that appears later is announced. */}
      <div aria-live="polite">
        {hasError ? (
          <p
            id={errorId}
            className={cn(
              "mt-1.5 text-[15px] leading-[1.65] font-medium",
              toneText.danger[tone],
            )}
          >
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
