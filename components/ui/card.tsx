import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toneLine, toneSurface, toneText, type Tone } from "./tone";

export interface CardProps extends ComponentProps<"div"> {
  tone?: Tone;
  /** `flat` drops the shadow; `outlined` is a hairline-only surface. */
  variant?: "raised" | "flat" | "outlined";
  /** Inner spacing preset. Use `none` for media or tables that bleed to the edge. */
  padding?: "none" | "sm" | "md" | "lg";
}

const PADDING = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
} as const;

/** Ivory surface with a gold hairline. */
export function Card({
  tone = "brand",
  variant = "raised",
  padding = "md",
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-2xl border",
        toneSurface[tone],
        toneLine[tone],
        variant === "raised" && "shadow-card",
        variant === "outlined" && "bg-transparent",
        PADDING[padding],
        className,
      )}
      {...props}
    />
  );
}

export interface CardHeaderProps
  extends Omit<ComponentProps<"div">, "title"> {
  title: ReactNode;
  description?: ReactNode;
  /** Right-aligned content: a button, badge or menu. */
  action?: ReactNode;
  tone?: Tone;
  /** Heading element for the title. */
  as?: "h2" | "h3" | "h4";
}

/** Title row for a `Card`. */
export function CardHeader({
  title,
  description,
  action,
  tone = "brand",
  as: Heading = "h3",
  className,
  ...props
}: CardHeaderProps) {
  return (
    <div
      className={cn("mb-4 flex items-start justify-between gap-4", className)}
      {...props}
    >
      <div className="min-w-0">
        <Heading
          className={cn(
            "font-serif text-xl leading-[1.45] font-semibold",
            toneText.heading[tone],
          )}
        >
          {title}
        </Heading>
        {description ? (
          <p className={cn("mt-1 text-[15px] leading-[1.7]", toneText.muted[tone])}>
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
