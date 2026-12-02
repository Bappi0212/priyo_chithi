import { cn } from "@/lib/utils";
import {
  DECORATIVE,
  HAIRLINE,
  type Cubic,
  type Point,
  cubicAt,
  cubicTo,
  f,
  leaf,
  polar,
  range,
  sweep,
  volute,
  xy,
} from "./geometry";

export interface FloralProps {
  /** Rendered width (px or any CSS length); the height follows the ornament's proportions. */
  size?: number | string;
  /** Hairline weight in CSS px — constant at every size. */
  strokeWidth?: number;
  className?: string;
}

/** Point on a cubic and the compass heading of the curve there. */
function along(curve: Cubic, t: number): { at: Point; deg: number } {
  const at = cubicAt(...curve, t);
  const ahead = cubicAt(...curve, Math.min(1, t + 0.002));
  const behind = cubicAt(...curve, Math.max(0, t - 0.002));
  const dx = ahead[0] - behind[0];
  const dy = ahead[1] - behind[1];
  return { at, deg: (Math.atan2(dx, -dy) * 180) / Math.PI };
}

/** Leaf with its midrib, set along compass heading `deg`. */
function veinedLeaf(base: Point, deg: number, length: number, width: number): string {
  const rib = polar(length * 0.72, deg, base);
  return `${leaf(base, deg, length, width)}M${xy(base)}L${xy(rib)}`;
}

/** Five rounded petals and a seeded heart — a jasmine (বেলি) blossom, translated to `centre`. */
function jasmine(centre: Point, radius: number, turn: number): string {
  return range(5)
    .map((i) => {
      const deg = turn + i * 72;
      return leaf(polar(radius * 0.18, deg, centre), deg, radius * 0.82, radius * 0.19, 0.35);
    })
    .join("");
}

/** A closed tuberose (রজনীগন্ধা) bud on a short pedicel. */
function bud(base: Point, deg: number, length: number): string {
  const tip = polar(length * 0.35, deg, base);
  return `M${xy(base)}L${xy(tip)}${leaf(tip, deg, length, length * 0.17)}`;
}

/* ------------------------------------------------------------------ *
 * FloralCorner — 160 box, top-left
 * ------------------------------------------------------------------ */

const SPRAY_STEM: Cubic = [
  [33, 19],
  [62, 8],
  [98, 14],
  [146, 9],
];

const SPRAY_LEAVES = [
  { t: 0.14, side: -1, length: 17, width: 3.6 },
  { t: 0.28, side: 1, length: 15, width: 3.3 },
  { t: 0.42, side: -1, length: 13, width: 3 },
  { t: 0.56, side: 1, length: 11, width: 2.6 },
];
const SPRAY_BUDS = [
  { t: 0.7, side: -1, length: 9 },
  { t: 0.78, side: 1, length: 8 },
  { t: 0.86, side: -1, length: 6.5 },
  { t: 0.93, side: 1, length: 5 },
];

const SPRAY =
  `M${xy(SPRAY_STEM[0])}${cubicTo(SPRAY_STEM)}` +
  SPRAY_LEAVES.map(({ t, side, length, width }) => {
    const { at, deg } = along(SPRAY_STEM, t);
    return veinedLeaf(at, deg + side * 52, length, width);
  }).join("") +
  SPRAY_BUDS.map(({ t, side, length }) => {
    const { at, deg } = along(SPRAY_STEM, t);
    return bud(at, deg + side * 38, length);
  }).join("");

const CORNER_BLOSSOM = jasmine([25, 25], 14, 135);
const SMALL_BLOSSOM = jasmine([50, 50], 7.5, 135 + 36);
const CORNER_LEAVES =
  veinedLeaf(polar(10, 112, [25, 25]), 112, 22, 4.4) +
  veinedLeaf(polar(10, 158, [25, 25]), 158, 22, 4.4);

/** Reflection across the corner's diagonal: turns the top spray into the left one. */
const ACROSS_DIAGONAL = "matrix(0 1 1 0 0 0)";

/**
 * Soft botanical corner: a jasmine blossom in the corner with sprays of
 * leaves and tuberose buds running along both edges. Drawn for the top-left;
 * flip with `-scale-x-100` / `-scale-y-100`.
 */
export function FloralCorner({ size = 140, strokeWidth = 1, className }: FloralProps) {
  return (
    <svg
      {...DECORATIVE}
      viewBox="0 0 160 160"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
    >
      <g className={HAIRLINE} strokeWidth={strokeWidth}>
        <path d={CORNER_LEAVES} />
        <path d={CORNER_BLOSSOM} />
        <path d={SMALL_BLOSSOM} />
        <path d={SPRAY} />
        <path d={SPRAY} transform={ACROSS_DIAGONAL} />
      </g>
      <g fill="currentColor" stroke="none">
        <circle cx="25" cy="25" r="2.6" />
        <circle cx="50" cy="50" r="1.5" />
        <circle cx="151" cy="8.6" r="1.3" />
        <circle cx="8.6" cy="151" r="1.3" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ *
 * FloralGarland — 320 × 64 swag
 * ------------------------------------------------------------------ */

const SWAG: Cubic = [
  [14, 9],
  [70, 58],
  [250, 58],
  [306, 9],
];
const GARLAND_LEAVES = range(18).map((i) => {
  const t = 0.05 + i * 0.05;
  const { at, deg } = along(SWAG, t);
  const side = i % 2 === 0 ? -1 : 1;
  const scale = 1 - Math.abs(t - 0.5) * 0.7;
  return veinedLeaf(at, deg + side * 48, 13 * scale, 2.9 * scale);
});
const GARLAND_BLOSSOMS = [0.22, 0.5, 0.78].map((t) => {
  const { at } = along(SWAG, t);
  return { at, radius: t === 0.5 ? 9.5 : 6.5 };
});
/* Strings of jasmine buds falling from each end, as on a wedding gate. */
const TASSEL = `M14 9${sweep([14, 9], 186, [12, 34], 180, 0.4)}`;

/**
 * Draped garland of leaves and jasmine blossoms with bead tassels at both
 * ends — a soft header or divider for the botanical themes.
 */
export function FloralGarland({ size = 300, strokeWidth = 1, className }: FloralProps) {
  return (
    <svg
      {...DECORATIVE}
      viewBox="0 0 320 64"
      width={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-auto max-w-full shrink-0", className)}
    >
      <g className={HAIRLINE} strokeWidth={strokeWidth}>
        <path d={`M${xy(SWAG[0])}${cubicTo(SWAG)}${GARLAND_LEAVES.join("")}`} />
        {GARLAND_BLOSSOMS.map(({ at, radius }) => (
          <path key={at[0]} d={jasmine(at, radius, 0)} />
        ))}
      </g>
      <g fill="currentColor" stroke="none">
        {GARLAND_BLOSSOMS.map(({ at, radius }) => (
          <circle key={at[0]} cx={f(at[0])} cy={f(at[1])} r={f(radius * 0.2)} />
        ))}
        <circle cx="14" cy="9" r="2.2" />
        <circle cx="306" cy="9" r="2.2" />
      </g>
      <path
        d={TASSEL}
        pathLength={6.002}
        strokeDasharray="0.001 0.999"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d={TASSEL}
        transform="matrix(-1 0 0 1 320 0)"
        pathLength={6.002}
        strokeDasharray="0.001 0.999"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ *
 * RoseSprig — 80 × 120, bloom at the top
 * ------------------------------------------------------------------ */

/* The heart: a tight spiral of petals unfurling from the centre. */
const ROSE_HEART = `M38.4 23.2${volute([38.4, 23.2], 70, 3.6, 7, true, 0.78)}`;
/*
 * The bloom in three-quarter view: an inner cup under the heart, the rim of
 * the back petals, and two outer petals that wrap the cup, each with a fold.
 */
const ROSE_CUP =
  "M32 24.5C31 31 35.4 35 41 34.6C46 34.2 49.4 30.6 49 25.6" +
  "M32 24.5C33 18.6 37.6 16 41.6 17.4C45.4 16.4 49.6 19.6 49 25.6" +
  "M32 24.5C27.6 22.8 23.6 25.4 23.8 30.6C24.2 38.8 31.6 45 40 45C48.4 45 55.6 39 56 31.6C56.2 26.4 52.8 23.6 49 25.6" +
  "M23.8 30.6C27.4 36.4 33.6 39.4 40.4 39.2M56 31.6C54 35 50.6 37.4 46.4 38.4";
const ROSE_SEPALS = "M33.4 43.4C34.4 47.6 37.2 49.8 40 50.5C42.8 49.8 45.6 47.6 46.6 43.4M40 45V50.5";
const ROSE_STEM: Cubic = [
  [40, 50.5],
  [41, 70],
  [34, 88],
  [42, 116],
];
const ROSE_LEAVES =
  veinedLeaf(cubicAt(...ROSE_STEM, 0.3), 58, 19, 4.2) +
  veinedLeaf(cubicAt(...ROSE_STEM, 0.52), 242, 17, 3.8) +
  veinedLeaf(cubicAt(...ROSE_STEM, 0.3), 104, 12, 2.8);
const ROSE_BUD_STEM: Cubic = [
  cubicAt(...ROSE_STEM, 0.62),
  [26, 76],
  [18, 70],
  [15, 60],
];
const ROSE_BUD =
  `M${xy(ROSE_BUD_STEM[0])}${cubicTo(ROSE_BUD_STEM)}` +
  `${leaf([15, 60], 350, 11, 2.6)}M15 60C11 58 10 54 11 50M15 60C19 58 20 55 19.4 51.5`;
const THORNS = [0.16, 0.42, 0.78].map((t) => {
  const { at, deg } = along(ROSE_STEM, t);
  const tip = polar(2.6, deg + (t === 0.42 ? -60 : 60), at);
  return `M${xy(at)}L${xy(tip)}`;
});

/**
 * A single long-stemmed rose with leaves and a bud, for the Rose Letter
 * theme — a love-letter flourish beside a greeting or signature.
 */
export function RoseSprig({ size = 64, strokeWidth = 1, className }: FloralProps) {
  return (
    <svg
      {...DECORATIVE}
      viewBox="8 8 64 112"
      width={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-auto shrink-0", className)}
    >
      <g className={HAIRLINE} strokeWidth={strokeWidth}>
        <path d={`${ROSE_HEART}${ROSE_CUP}${ROSE_SEPALS}`} />
        <path d={`M${xy(ROSE_STEM[0])}${cubicTo(ROSE_STEM)}${ROSE_LEAVES}${ROSE_BUD}${THORNS.join("")}`} />
      </g>
    </svg>
  );
}
