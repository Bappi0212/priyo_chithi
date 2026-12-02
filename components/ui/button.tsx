import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";
import { toneFocus, type Tone } from "./tone";

export type ButtonVariant =
  | "primary"
  | "secondary"
  /** Alias of `secondary`. */
  | "outline"
  | "ghost"
  | "gold"
  | "danger"
  | "whatsapp";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** `"inv"` re-skins the button with the invitation theme tokens. */
  tone?: Tone;
  /** Stretch to the width of the container. */
  fullWidth?: boolean;
}

const BASE =
  "relative inline-flex select-none items-center justify-center text-center font-sans font-semibold leading-[1.4] no-underline transition-[background-color,border-color,color,box-shadow,filter,transform] duration-200 ease-luxe active:scale-[0.98] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-disabled:shadow-none";

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-11 gap-1.5 rounded-xl px-4 py-2 text-[15px]",
  md: "min-h-12 gap-2 rounded-xl px-5 py-2.5 text-base",
  lg: "min-h-14 gap-2.5 rounded-2xl px-7 py-3 text-lg",
};

const WHATSAPP =
  "bg-[#128c7e] bg-linear-to-b from-[#17a08f] to-[#0e7468] text-white shadow-card hover:brightness-110 active:brightness-95";

const DANGER = "bg-red-700 text-white shadow-card hover:bg-red-800 active:bg-red-900";

const VARIANTS: Record<Tone, Record<ButtonVariant, string>> = {
  brand: {
    primary:
      "bg-maroon-900 text-ivory-50 shadow-card hover:bg-maroon-800 active:bg-maroon-950",
    secondary:
      "border border-gold-500/70 bg-ivory-50 text-maroon-900 hover:border-gold-600 hover:bg-gold-50 active:bg-gold-100",
    outline:
      "border border-gold-500/70 bg-ivory-50 text-maroon-900 hover:border-gold-600 hover:bg-gold-50 active:bg-gold-100",
    ghost:
      "text-maroon-900 hover:bg-maroon-900/[0.07] active:bg-maroon-900/[0.12]",
    gold: "bg-gold-300 bg-linear-to-b from-gold-200 via-gold-300 to-gold-400 text-maroon-950 shadow-gold hover:brightness-105 active:brightness-95",
    danger: DANGER,
    whatsapp: WHATSAPP,
  },
  inv: {
    // Text-carrying roles use primary-deep: plain primary is below 4.5:1 for
    // text in the lighter themes (see the token notes in lib/themes.ts).
    primary:
      "bg-inv-primary-deep text-inv-on-primary shadow-card hover:brightness-[0.92] active:brightness-[0.86]",
    secondary:
      "border border-inv-line bg-transparent text-inv-primary-deep hover:border-inv-accent hover:bg-inv-primary/10 active:bg-inv-primary/15",
    outline:
      "border border-inv-line bg-transparent text-inv-primary-deep hover:border-inv-accent hover:bg-inv-primary/10 active:bg-inv-primary/15",
    ghost: "text-inv-primary-deep hover:bg-inv-primary/10 active:bg-inv-primary/15",
    gold: "bg-inv-accent text-inv-on-accent shadow-card hover:bg-inv-accent-soft active:bg-inv-accent-soft",
    danger: DANGER,
    whatsapp: WHATSAPP,
  },
};

/**
 * Class string for anything that should look like a button (used by
 * `Button`, `ButtonLink` and the few places that style a `<label>` or
 * `<summary>` as one).
 */
export function buttonClasses(
  {
    variant = "primary",
    size = "md",
    tone = "brand",
    fullWidth = false,
  }: ButtonStyleProps = {},
  className?: string,
): string {
  return cn(
    BASE,
    SIZES[size],
    VARIANTS[tone][variant],
    toneFocus[tone],
    fullWidth && "w-full",
    className,
  );
}

export interface ButtonContentProps {
  loading?: boolean;
  /** Replaces the label while `loading`. */
  loadingText?: ReactNode;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
}

const ICON_SLOT = "inline-flex shrink-0 items-center [&>svg]:size-[1.2em]";

/** Icon + label layout shared by `Button` and `ButtonLink`. */
export function ButtonContent({
  loading = false,
  loadingText,
  leftIcon,
  rightIcon,
  children,
}: ButtonContentProps) {
  return (
    <>
      {loading ? (
        <Spinner size="1.15em" />
      ) : leftIcon ? (
        <span aria-hidden="true" className={ICON_SLOT}>
          {leftIcon}
        </span>
      ) : null}
      {children !== null && children !== undefined && children !== false ? (
        <span className="min-w-0">
          {loading && loadingText ? loadingText : children}
        </span>
      ) : null}
      {rightIcon && !loading ? (
        <span aria-hidden="true" className={ICON_SLOT}>
          {rightIcon}
        </span>
      ) : null}
    </>
  );
}

export interface ButtonProps
  extends ComponentProps<"button">,
    ButtonStyleProps,
    Omit<ButtonContentProps, "children"> {}

/**
 * The standard action button.
 *
 * `type` defaults to `"button"` — pass `type="submit"` for form submission.
 * While `loading` the button is disabled, shows a spinner in place of the
 * left icon and reports `aria-busy`.
 */
export function Button({
  variant,
  size,
  tone,
  fullWidth,
  loading = false,
  loadingText,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, tone, fullWidth }, className)}
      {...props}
    >
      <ButtonContent
        loading={loading}
        loadingText={loadingText}
        leftIcon={leftIcon}
        rightIcon={rightIcon}
      >
        {children}
      </ButtonContent>
    </button>
  );
}
