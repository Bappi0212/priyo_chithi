import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";
import { toneFocus, type Tone } from "./tone";

export type IconButtonVariant =
  | "ghost"
  | "secondary"
  /** Alias of `secondary`. */
  | "outline"
  | "primary"
  | "gold"
  | "danger"
  /** Dark translucent chip for controls that sit on top of a photograph. */
  | "overlay";

export type IconButtonSize = "sm" | "md" | "lg";

export interface IconButtonProps
  extends Omit<ComponentProps<"button">, "aria-label"> {
  /** Required: an icon-only control has no visible text. */
  "aria-label": string;
  /** The icon. May also be passed as `children`. */
  icon?: ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  shape?: "circle" | "square";
  tone?: Tone;
  loading?: boolean;
}

const BASE =
  "relative inline-flex shrink-0 select-none items-center justify-center transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-luxe active:scale-95 motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-40";

/** `sm` is 36px to the eye; the pseudo-element keeps its tap target at 44px. */
const SIZES: Record<IconButtonSize, string> = {
  sm: "size-9 after:absolute after:-inset-1 after:content-[''] [&>svg]:size-[18px]",
  md: "size-11 [&>svg]:size-5",
  lg: "size-13 [&>svg]:size-6",
};

const DANGER =
  "text-red-700 hover:bg-red-600/10 active:bg-red-600/15";
const OVERLAY =
  "bg-maroon-950/70 text-ivory-50 backdrop-blur-sm hover:bg-maroon-950/90 active:bg-maroon-950";

const VARIANTS: Record<Tone, Record<IconButtonVariant, string>> = {
  brand: {
    ghost:
      "text-ink-600 hover:bg-maroon-900/[0.07] hover:text-maroon-900 active:bg-maroon-900/[0.12]",
    secondary:
      "border border-gold-500/60 bg-ivory-50 text-maroon-900 hover:border-gold-600 hover:bg-gold-50 active:bg-gold-100",
    outline:
      "border border-gold-500/60 bg-ivory-50 text-maroon-900 hover:border-gold-600 hover:bg-gold-50 active:bg-gold-100",
    primary:
      "bg-maroon-900 text-ivory-50 shadow-card hover:bg-maroon-800 active:bg-maroon-950",
    gold: "bg-gold-300 text-maroon-950 shadow-gold hover:bg-gold-200 active:bg-gold-400",
    danger: DANGER,
    overlay: OVERLAY,
  },
  inv: {
    ghost:
      "text-inv-muted hover:bg-inv-primary/10 hover:text-inv-primary active:bg-inv-primary/15",
    secondary:
      "border border-inv-line bg-transparent text-inv-primary hover:border-inv-accent hover:bg-inv-primary/10 active:bg-inv-primary/15",
    outline:
      "border border-inv-line bg-transparent text-inv-primary hover:border-inv-accent hover:bg-inv-primary/10 active:bg-inv-primary/15",
    primary:
      "bg-inv-primary text-inv-on-primary shadow-card hover:bg-inv-primary-deep active:bg-inv-primary-deep",
    gold: "bg-inv-accent text-inv-on-accent shadow-card hover:bg-inv-accent-soft active:bg-inv-accent-soft",
    danger:
      "text-[color:color-mix(in_oklab,#dc2626_58%,var(--inv-ink))] hover:bg-red-600/15 active:bg-red-600/20",
    overlay: OVERLAY,
  },
};

/** Icon-only button. `aria-label` is mandatory; `type` defaults to `"button"`. */
export function IconButton({
  icon,
  variant = "ghost",
  size = "md",
  shape = "circle",
  tone = "brand",
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        BASE,
        SIZES[size],
        shape === "circle" ? "rounded-full" : "rounded-xl",
        VARIANTS[tone][variant],
        toneFocus[tone],
        className,
      )}
      {...props}
    >
      {loading ? <Spinner size={size === "lg" ? 24 : 18} /> : (icon ?? children)}
    </button>
  );
}
