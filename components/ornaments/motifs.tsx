import { cn } from "@/lib/utils";
import {
  DECORATIVE,
  HAIRLINE,
  type Cubic,
  crossing,
  cubicTo,
  dotRing,
  dotted,
  mapCubic,
  mirrorX,
  petal,
  petalEdge,
  reverseCubic,
  rotate,
  splitCubic,
  sweep,
  xy,
} from "./geometry";

export interface MotifProps {
  /** Rendered width (px or any CSS length); the height follows the motif's proportions. */
  size?: number | string;
  /** Hairline weight in CSS px — constant at every size. */
  strokeWidth?: number;
  className?: string;
}

/* ------------------------------------------------------------------ *
 * Lotus (পদ্ম) — side view
 * ------------------------------------------------------------------ */

/**
 * One side petal of the lotus in profile, leaning `deg` to the right. Its
 * inner edge is drawn only from where it emerges behind `front`.
 */
function sidePetal(edge: Cubic, deg: number, front: Cubic, frontDeg: number): string {
  const place = (curve: Cubic, angle: number) =>
    mapCubic(curve, (point) => rotate(point, angle));
  const outer = place(edge, deg);
  const inner = place(mapCubic(edge, mirrorX), deg);
  const hidden = crossing(inner, place(front, frontDeg));
  const [, visible] = splitCubic(inner, hidden);
  return `M${xy(outer[0])}${cubicTo(outer)}${cubicTo(reverseCubic(visible))}`;
}

const LOTUS_FRONT = petalEdge(1.5, 35, 7.4);
const LOTUS_MID = petalEdge(1.5, 32, 7.6);
const LOTUS_LOW = petalEdge(1.5, 26.5, 6.6);

const LOTUS_RIGHT =
  sidePetal(LOTUS_MID, 33, LOTUS_FRONT, 0) +
  sidePetal(LOTUS_LOW, 65, LOTUS_MID, 33);
const LOTUS_CENTRE = `${petal(1.5, 35, 7.4)}M0 -8V-24`;
/* Water line: a shallow cradle that ends in two small curls. */
const LOTUS_BASE = `M0 3.6${sweep([0, 3.6], 90, [22, 1.6], 70, 0.4)}`;

/**
 * Lotus in profile — five layered petals on a curved water line. A small
 * accent for headings, cards and dividers.
 */
export function LotusMotif({ size = 48, strokeWidth = 1, className }: MotifProps) {
  return (
    <svg
      {...DECORATIVE}
      viewBox="-34 -38 68 46"
      width={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
    >
      <g className={HAIRLINE} strokeWidth={strokeWidth}>
        <path d={LOTUS_CENTRE} />
        <path d={LOTUS_RIGHT + LOTUS_BASE} />
        <path d={LOTUS_RIGHT + LOTUS_BASE} transform="scale(-1 1)" />
      </g>
      <g fill="currentColor" stroke="none">
        <circle cx="26.5" cy="1" r="1.3" />
        <circle cx="-26.5" cy="1" r="1.3" />
        <circle cx="31" cy="0.4" r="0.8" />
        <circle cx="-31" cy="0.4" r="0.8" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ *
 * Paisley (কলকা)
 * ------------------------------------------------------------------ */

/** Paisley drop: a round bulb whose neck sweeps up and hooks over to the right. */
function paisley(
  cx: number,
  cy: number,
  radius: number,
  tipX: number,
  tipY: number,
): string {
  const left: [number, number] = [cx - radius, cy];
  const right: [number, number] = [cx + radius, cy];
  const tip: [number, number] = [tipX, tipY];
  const r = radius.toFixed(1);
  return (
    `M${xy(tip)}${sweep(tip, 292, left, 180, 0.52)}` +
    `A${r} ${r} 0 0 0 ${xy(right)}` +
    `${sweep(right, 0, tip, 104, 0.5)}Z`
  );
}

const PAISLEY_OUTER = paisley(21, 43, 17, 37.5, 8.5);
const PAISLEY_INNER = paisley(21, 43, 10.6, 28.5, 16.5);
const PAISLEY_BEADS = `M41.5 5.2${sweep([41.5, 5.2], 286, [0.6, 43], 180, 0.52)}A20.4 20.4 0 0 0 10 60.2`;

/**
 * Kalka — the Bengali paisley drop, beaded along its back with a seed
 * blossom in the bulb. `flip` mirrors it so pairs can face each other.
 */
export function PaisleyMotif({
  size = 32,
  strokeWidth = 1,
  flip = false,
  className,
}: MotifProps & { flip?: boolean }) {
  return (
    <svg
      {...DECORATIVE}
      viewBox="-2 0 48 64"
      width={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
    >
      <g transform={flip ? "matrix(-1 0 0 1 44 0)" : undefined}>
        <g className={HAIRLINE} strokeWidth={strokeWidth}>
          <path d={PAISLEY_OUTER} />
          <path d={PAISLEY_INNER} />
        </g>
        <path {...dotted(PAISLEY_BEADS, 15, 1.7)} />
        <g transform="translate(21 43)">
          <path {...dotRing(5.2, 6, 1.9)} />
          <circle r="1.7" fill="currentColor" stroke="none" />
        </g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ *
 * Sparkle
 * ------------------------------------------------------------------ */

const SPARKLE =
  "M0-12C.8-4.4 4.4-.8 12 0 4.4.8.8 4.4 0 12-.8 4.4-4.4.8-12 0-4.4-.8-.8-4.4 0-12Z";
const SPARKLE_RAYS =
  "M0-5.4C.3-1.6 1.6-.3 5.4 0 1.6.3.3 1.6 0 5.4-.3 1.6-1.6.3-5.4 0-1.6-.3-.3-1.6 0-5.4Z";

/**
 * A single four-point sparkle. `rays` adds a second, smaller star turned
 * 45° for a brighter "first star of the evening" accent.
 */
export function SparkleMotif({
  size = 16,
  rays = false,
  className,
}: Pick<MotifProps, "size" | "className"> & { rays?: boolean }) {
  return (
    <svg
      {...DECORATIVE}
      viewBox="-12 -12 24 24"
      width={size}
      height={size}
      fill="currentColor"
      className={cn("shrink-0", className)}
    >
      <path d={SPARKLE} />
      {rays && <path d={SPARKLE_RAYS} transform="rotate(45)" opacity="0.7" />}
    </svg>
  );
}
