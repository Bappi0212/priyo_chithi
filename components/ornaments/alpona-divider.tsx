import { cn } from "@/lib/utils";
import {
  DECORATIVE,
  HAIRLINE,
  type Point,
  dotRing,
  petal,
  sweep,
  volute,
  xy,
} from "./geometry";

export interface AlponaDividerProps {
  /** `wide` for section breaks, `compact` under headings and inside cards. */
  variant?: "wide" | "compact";
  /** Rendered width (px or any CSS length); the height follows. Never wider than its container. */
  size?: number | string;
  /** Hairline weight in CSS px — constant at every size. */
  strokeWidth?: number;
  className?: string;
}

/** Engraved rule: a filled sliver that thins from `weight` at `from` to a point at `to`. */
function taper(from: number, to: number, weight: number): string {
  const half = weight / 2;
  const mid = from + (to - from) * 0.45;
  return `M${from} ${-half}Q${mid} ${-half * 0.9} ${to} 0Q${mid} ${half * 0.9} ${from} ${half}Z`;
}

/* ------------------------------------------------------------------ *
 * Wide — drawn in a 320 × 36 box centred on the origin
 * ------------------------------------------------------------------ */

/* Centre: a four-petal lotus blossom seen from above, with a dot in each gap. */
const MAIN_PETAL = petal(3.2, 13.5, 3.9);
const SIDE_PETAL = petal(3.2, 10.5, 3.2);

/* A scroll that rises from the rule and rolls back over towards the centre. */
const CURL_START: Point = [17, -1.2];
const CURL_TOP: Point = [33, -8.6];
const CURL =
  `M${xy(CURL_START)}${sweep(CURL_START, 52, CURL_TOP, 96, 0.42)}` +
  volute(CURL_TOP, 96, 3.6, 5, true, 0.68);
/* A smaller, later scroll that dips below the rule. */
const DIP_START: Point = [38, 1];
const DIP_LOW: Point = [52, 6.4];
const DIP =
  `M${xy(DIP_START)}${sweep(DIP_START, 118, DIP_LOW, 86, 0.42)}` +
  volute(DIP_LOW, 86, 2.6, 5, false, 0.68);

const WIDE_RULE = taper(16, 150, 1.5);

/* ------------------------------------------------------------------ *
 * Compact — drawn in a 160 × 20 box centred on the origin
 * ------------------------------------------------------------------ */

const LOZENGE = "M0 -6.5L4.4 0L0 6.5L-4.4 0Z";
const COMPACT_RULE = taper(9, 70, 1.2);

/**
 * Horizontal alpona divider: a small lotus blossom at the centre, scrolls
 * that curl off the rule on either side, and engraved rules that taper to a
 * point and end in dots. Colour comes from `currentColor`.
 */
export function AlponaDivider({
  variant = "wide",
  size,
  strokeWidth = 1,
  className,
}: AlponaDividerProps) {
  const wide = variant === "wide";

  if (!wide) {
    return (
      <svg
        {...DECORATIVE}
        viewBox="-80 -10 160 20"
        width={size ?? 140}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn("h-auto max-w-full shrink-0", className)}
      >
        <g className={HAIRLINE} strokeWidth={strokeWidth}>
          <path d={LOZENGE} />
        </g>
        <g fill="currentColor" stroke="none">
          <circle r="1.7" />
          <path d={COMPACT_RULE} />
          <path d={COMPACT_RULE} transform="scale(-1 1)" />
          <circle cx="73.5" r="1.25" />
          <circle cx="-73.5" r="1.25" />
          <circle cx="77.6" r="0.75" />
          <circle cx="-77.6" r="0.75" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      {...DECORATIVE}
      viewBox="-160 -18 320 36"
      width={size ?? 280}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-auto max-w-full shrink-0", className)}
    >
      <g className={HAIRLINE} strokeWidth={strokeWidth}>
        <path d={MAIN_PETAL} />
        <path d={MAIN_PETAL} transform="rotate(180)" />
        <path d={SIDE_PETAL} transform="rotate(90)" />
        <path d={SIDE_PETAL} transform="rotate(270)" />
        <path d={CURL + DIP} />
        <path d={CURL + DIP} transform="scale(-1 1)" />
      </g>
      <g fill="currentColor" stroke="none">
        <circle r="1.9" />
        <path d={WIDE_RULE} />
        <path d={WIDE_RULE} transform="scale(-1 1)" />
        <circle cx="155" r="1.5" />
        <circle cx="-155" r="1.5" />
        <circle cx="159.6" r="0.9" />
        <circle cx="-159.6" r="0.9" />
      </g>
      <path {...dotRing(8.6, 4, 1.5)} transform="rotate(45)" />
    </svg>
  );
}
