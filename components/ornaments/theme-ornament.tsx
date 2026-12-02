import type { ReactNode } from "react";
import type { OrnamentStyle } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { AlponaCorner } from "./alpona-corner";
import { AlponaDivider } from "./alpona-divider";
import { AlponaRosette } from "./alpona-rosette";
import { BalloonCluster, ConfettiScatter, StarField } from "./celebration";
import { FloralCorner, FloralGarland, RoseSprig } from "./floral";
import { LotusMotif, SparkleMotif } from "./motifs";

export type OrnamentPlacement = "corner" | "divider" | "backdrop";

export interface ThemeOrnamentProps {
  ornament: OrnamentStyle;
  tone: "light" | "dark";
  /**
   * `corner`: one top-left corner piece (flip it for the others).
   * `divider`: a horizontal section break.
   * `backdrop`: a faint full-bleed layer that fills its positioned parent.
   */
  placement: OrnamentPlacement;
  /** Seeds the scattered backdrops so several sections on one page differ. */
  seed?: number;
  className?: string;
}

/*
 * cn() only joins class names, so when two utilities of the same kind meet,
 * the one Tailwind happens to emit later wins. Defaults are therefore only
 * added when the caller's className does not set that property itself.
 */
const TEXT_COLOUR =
  /^(?:[\w-]+:)*!?text-(?!(?:xs|sm|base|lg|xl|\d|\[\d|left|right|center|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip|shadow)\b)/;

function hasClass(className: string | undefined, pattern: RegExp): boolean {
  return !!className && className.split(/\s+/).some((token) => pattern.test(token));
}

/** `fallback` unless `className` already sets a text colour. */
function textColour(className: string | undefined, fallback: string): string | undefined {
  return hasClass(className, TEXT_COLOUR) ? undefined : fallback;
}

/** A centre motif between two hairlines that fade out towards the edges. */
function MotifRule({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex items-center gap-3",
        !hasClass(className, /^(?:[\w-]+:)*!?w-/) && "w-full",
        !hasClass(className, /^(?:[\w-]+:)*!?max-w-/) && "max-w-xs",
        className,
      )}
    >
      <span className="h-px flex-1 bg-linear-to-r from-transparent to-current opacity-60" />
      {children}
      <span className="h-px flex-1 bg-linear-to-l from-transparent to-current opacity-60" />
    </div>
  );
}

function RoseRule({ className }: { className?: string }) {
  return (
    <MotifRule className={className}>
      {/* The sprig is drawn upright; the box reserves its footprint once laid on its side. */}
      <span className="grid h-6 w-10 place-items-center">
        <RoseSprig size={22} className="-rotate-90" />
      </span>
    </MotifRule>
  );
}

/**
 * The right ornament for a theme, so page code can stay theme-agnostic:
 * pass `theme.ornament`, `theme.tone` and where it goes. Colours come from
 * the theme tokens unless `className` sets its own text colour, and a divider's
 * default width (`w-full max-w-xs`) gives way to the caller's `w-*` / `max-w-*`.
 */
export function ThemeOrnament({ ornament, tone, placement, seed = 1, className }: ThemeOrnamentProps) {
  const dark = tone === "dark";

  if (placement === "backdrop") {
    const layer = cn(
      "pointer-events-none absolute inset-0 overflow-hidden",
      textColour(className, "text-inv-accent"),
      className,
    );
    switch (ornament) {
      case "stars":
        return <StarField seed={seed} className={cn(textColour(className, "text-inv-accent-soft"), className)} />;
      case "confetti":
        return <ConfettiScatter seed={seed} className={className} />;
      case "rose":
        return (
          <ConfettiScatter
            seed={seed}
            count={18}
            shapes={["petal"]}
            palette={["var(--inv-primary)", "var(--inv-envelope-deep)", "var(--inv-accent-soft)"]}
            className={cn("opacity-60", className)}
          />
        );
      case "floral":
      case "alpona":
        return (
          <div aria-hidden="true" className={cn(layer, "grid place-items-center")}>
            <AlponaRosette
              density={ornament === "alpona" ? "rich" : "simple"}
              className={cn(
                "h-auto w-[min(120vw,44rem)]",
                dark ? "opacity-[0.16]" : "opacity-[0.12]",
              )}
            />
          </div>
        );
    }
  }

  const colour = cn(textColour(className, "text-inv-accent"), className);

  if (placement === "divider") {
    switch (ornament) {
      case "alpona":
        return <AlponaDivider className={colour} />;
      case "floral":
        return <FloralGarland size={240} className={colour} />;
      case "stars":
        return (
          <MotifRule className={colour}>
            <SparkleMotif size={14} className="opacity-70" />
            <SparkleMotif size={22} rays />
            <SparkleMotif size={14} className="opacity-70" />
          </MotifRule>
        );
      case "confetti":
        return (
          <MotifRule className={cn(textColour(className, "text-inv-primary"), className)}>
            <span className="size-1.5 rounded-full bg-inv-accent" />
            <LotusMotif size={30} />
            <span className="size-1.5 rounded-full bg-inv-accent" />
          </MotifRule>
        );
      case "rose":
        return <RoseRule className={cn(textColour(className, "text-inv-primary"), className)} />;
    }
  }

  switch (ornament) {
    case "alpona":
      return <AlponaCorner className={colour} />;
    case "floral":
      return <FloralCorner className={colour} />;
    case "stars":
      return (
        <div aria-hidden="true" className={cn("relative size-28", colour)}>
          <SparkleMotif size={26} rays className="absolute top-3 left-4" />
          <SparkleMotif size={12} className="absolute top-12 left-14 opacity-70" />
          <SparkleMotif size={9} className="absolute top-2 left-16 opacity-60" />
          <span className="absolute top-16 left-6 size-1 rounded-full bg-current opacity-70" />
        </div>
      );
    case "confetti":
      return <BalloonCluster size={96} className={cn(textColour(className, "text-inv-muted"), className)} />;
    case "rose":
      return <RoseSprig size={72} className={cn("-rotate-[28deg]", textColour(className, "text-inv-primary"), className)} />;
  }
}
