import type { CSSProperties } from "react";
import { cn, seededRandom } from "@/lib/utils";
import { DECORATIVE, type Point, cubicAt, f, range, xy } from "./geometry";

const SPARKLE_PATH =
  "M0-12C.8-4.4 4.4-.8 12 0 4.4.8.8 4.4 0 12-.8 4.4-4.4.8-12 0-4.4-.8-.8-4.4 0-12Z";

/** Theme colours used when no palette is passed (they follow the invitation's tokens). */
const THEME_PALETTE = [
  "var(--inv-primary, #E8587C)",
  "var(--inv-accent, #F2A93B)",
  "var(--inv-accent-soft, #FFD27A)",
] as const;

/* ------------------------------------------------------------------ *
 * StarField
 * ------------------------------------------------------------------ */

export interface StarFieldProps {
  /** Number of stars. */
  count?: number;
  /** Same seed, same sky — on the server and in the browser. */
  seed?: number;
  /** Turn the twinkle off (e.g. behind long text). */
  still?: boolean;
  /** Positioning and colour; by default the field fills its positioned parent. */
  className?: string;
}

/**
 * A night sky of pin-point stars and a few four-point sparkles, scattered
 * deterministically and twinkling out of step. Fills the nearest positioned
 * ancestor; colour comes from `currentColor`.
 */
export function StarField({ count = 36, seed = 7, still = false, className }: StarFieldProps) {
  const random = seededRandom(seed);
  const stars = range(count).map((i) => {
    const sparkle = random() < 0.22;
    const size = sparkle ? 7 + random() * 9 : 1.4 + random() * 1.8;
    return {
      key: i,
      sparkle,
      size,
      left: random() * 100,
      top: random() * 100,
      opacity: sparkle ? 0.75 + random() * 0.25 : 0.4 + random() * 0.6,
      delay: random() * 5,
      duration: 2.2 + random() * 3,
    };
  });

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      {stars.map((star) => {
        const style: CSSProperties = {
          left: `${f(star.left)}%`,
          top: `${f(star.top)}%`,
          width: `${f(star.size)}px`,
          height: `${f(star.size)}px`,
          margin: `${f(-star.size / 2)}px 0 0 ${f(-star.size / 2)}px`,
          opacity: f(star.opacity),
          animationDelay: `${f(star.delay)}s`,
          animationDuration: `${f(star.duration)}s`,
        };
        return star.sparkle ? (
          <svg
            key={star.key}
            {...DECORATIVE}
            viewBox="-12 -12 24 24"
            fill="currentColor"
            className={cn("absolute", !still && "animate-twinkle")}
            style={style}
          >
            <path d={SPARKLE_PATH} />
          </svg>
        ) : (
          <span
            key={star.key}
            className={cn(
              "absolute rounded-full bg-current",
              !still && "animate-twinkle",
            )}
            style={style}
          />
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * ConfettiScatter
 * ------------------------------------------------------------------ */

export type ConfettiShape = "dot" | "ribbon" | "triangle" | "square" | "petal";

const CONFETTI_PATHS: Record<ConfettiShape, string> = {
  dot: "M0-5a5 5 0 1 1 0 10a5 5 0 1 1 0-10Z",
  ribbon: "M-9-2.6C-5.5-6 -2.5-6 0-2.6S5.5 .8 9-2.6V2.6C5.5 6 2.5 6 0 2.6S-5.5-.8-9 2.6Z",
  triangle: "M0-6L5.6 4H-5.6Z",
  square: "M-4-4H4V4H-4Z",
  petal: "M0-7C5-4 5 3 0 7C-5 3-5-4 0-7Z",
};
const DEFAULT_SHAPES: readonly ConfettiShape[] = ["dot", "ribbon", "triangle", "square", "dot", "ribbon"];

export interface ConfettiScatterProps {
  /** Number of pieces. */
  count?: number;
  seed?: number;
  /** CSS colours (hex, rgb() or var()). Defaults to the invitation theme's primary and accents. */
  palette?: readonly string[];
  /** Which paper shapes to cut. */
  shapes?: readonly ConfettiShape[];
  /** Keep the centre clear for text: pieces gather towards the edges. */
  edges?: boolean;
  className?: string;
}

/**
 * Still paper confetti — dots, curled ribbons, triangles and squares —
 * scattered deterministically over the nearest positioned ancestor.
 */
export function ConfettiScatter({
  count = 34,
  seed = 11,
  palette = THEME_PALETTE,
  shapes = DEFAULT_SHAPES,
  edges = true,
  className,
}: ConfettiScatterProps) {
  const random = seededRandom(seed);
  const pieces = range(count).map((i) => {
    let left = random() * 100;
    let top = random() * 100;
    if (edges && left > 22 && left < 78 && top > 18 && top < 82) {
      // Push central pieces out to the nearest side band.
      if (random() < 0.5) left = left < 50 ? left - 20 : left + 20;
      else top = top < 50 ? top - 18 : top + 18;
    }
    return {
      key: i,
      d: CONFETTI_PATHS[shapes[Math.floor(random() * shapes.length)]],
      colour: palette[Math.floor(random() * palette.length)],
      left,
      top,
      size: 12 + random() * 12,
      rotate: Math.round(random() * 360),
      opacity: 0.7 + random() * 0.3,
    };
  });

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      {pieces.map((piece) => (
        <svg
          key={piece.key}
          {...DECORATIVE}
          viewBox="-10 -10 20 20"
          className="absolute"
          style={{
            left: `${f(piece.left)}%`,
            top: `${f(piece.top)}%`,
            width: `${f(piece.size)}px`,
            height: `${f(piece.size)}px`,
            margin: `${f(-piece.size / 2)}px 0 0 ${f(-piece.size / 2)}px`,
            transform: `rotate(${piece.rotate}deg)`,
            opacity: f(piece.opacity),
          }}
        >
          <path d={piece.d} fill={piece.colour} />
        </svg>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * BalloonCluster
 * ------------------------------------------------------------------ */

const BALLOON =
  "M0-27C13.2-27 22-16.4 22-4.2C22 10.4 10.6 22.4 0 25C-10.6 22.4-22 10.4-22-4.2C-22-16.4-13.2-27 0-27Z";
const KNOT = "M0 24.6L3 29.4H-3Z";
const GLOSS = "M-12.5-10C-12.5-17.2-7.4-21.6-1.6-22.4C-6.8-19.4-9.6-15-10-9.4Z";

const BALLOONS: ReadonlyArray<{ at: Point; tilt: number; scale: number }> = [
  { at: [31, 56], tilt: -16, scale: 0.9 },
  { at: [89, 54], tilt: 14, scale: 0.86 },
  { at: [60, 33], tilt: 0, scale: 1 },
];
const GATHER: Point = [60, 132];

/**
 * Three balloons on curling strings tied with a small bow. Balloon colours
 * come from `palette` (theme colours by default); strings use `currentColor`.
 */
export function BalloonCluster({
  size = 120,
  palette = THEME_PALETTE,
  className,
}: {
  /** Rendered width in px or any CSS length. */
  size?: number | string;
  palette?: readonly string[];
  className?: string;
}) {
  return (
    <svg
      {...DECORATIVE}
      viewBox="0 0 120 150"
      width={size}
      fill="none"
      className={cn("h-auto shrink-0", className)}
    >
      <g stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" opacity="0.7">
        {BALLOONS.map(({ at, tilt, scale }) => {
          const knot = knotPoint(at, tilt, scale);
          const mid: Point = [(knot[0] + GATHER[0]) / 2 + (knot[0] < 60 ? 6 : -6), (knot[1] + GATHER[1]) / 2];
          return <path key={at[0]} d={`M${xy(knot)}Q${xy(mid)} ${xy(GATHER)}`} />;
        })}
        <path d="M60 132C54 127 50 132 54 134.5C56.5 136 59 133.5 60 132C61 133.5 63.5 136 66 134.5C70 132 66 127 60 132M60 132C58.5 137 57 141 54.5 145M60 132C61.8 137 63.5 141 66.5 144.5" />
      </g>
      {BALLOONS.map(({ at, tilt, scale }, i) => (
        <g
          key={at[0]}
          transform={`translate(${at[0]} ${at[1]}) rotate(${tilt}) scale(${scale})`}
          fill={palette[i % palette.length]}
        >
          <path d={BALLOON} />
          <path d={KNOT} />
          <path d={GLOSS} fill="#fff" opacity="0.45" />
          <path d={BALLOON} fill="#000" opacity="0.06" transform="translate(3 2) scale(0.86)" />
        </g>
      ))}
    </svg>
  );
}

function knotPoint(at: Point, tilt: number, scale: number): Point {
  const rad = (tilt * Math.PI) / 180;
  const y = 29.4 * scale;
  return [at[0] - Math.sin(rad) * y, at[1] + Math.cos(rad) * y];
}

/* ------------------------------------------------------------------ *
 * BuntingGarland
 * ------------------------------------------------------------------ */

export interface BuntingGarlandProps {
  /** Number of pennants. */
  count?: number;
  palette?: readonly string[];
  className?: string;
}

/**
 * A string of paper pennants sagging gently across the full width of its
 * container. Pennant colours cycle through `palette`; the string uses
 * `currentColor`.
 */
export function BuntingGarland({ count = 11, palette = THEME_PALETTE, className }: BuntingGarlandProps) {
  const width = count * 26 + 12;
  const sag = Math.min(26, count * 1.9);
  const rope: [Point, Point, Point, Point] = [
    [2, 4],
    [width * 0.3, 4 + sag * 1.33],
    [width * 0.7, 4 + sag * 1.33],
    [width - 2, 4],
  ];
  const pennants = range(count).map((i) => {
    const t0 = (i + 0.62) / (count + 0.24) - 0.012;
    const t1 = t0 + 0.72 / (count + 0.24);
    const a = cubicAt(...rope, t0);
    const b = cubicAt(...rope, t1);
    const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const tip: Point = [mid[0] - Math.sin(angle) * 22, mid[1] + Math.cos(angle) * 22];
    return { key: i, d: `M${xy(a)}L${xy(b)}L${xy(tip)}Z`, colour: palette[i % palette.length], a, b };
  });

  return (
    <svg
      {...DECORATIVE}
      viewBox={`0 0 ${f(width)} ${f(sag + 32)}`}
      width="100%"
      className={cn("block h-auto w-full shrink-0", className)}
      fill="none"
    >
      {pennants.map((p) => (
        <path key={p.key} d={p.d} fill={p.colour} />
      ))}
      <path
        d={`M${xy(rope[0])}C${xy(rope[1])} ${xy(rope[2])} ${xy(rope[3])}`}
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.75"
      />
      {pennants.map((p) => (
        <circle key={p.key} cx={f(p.a[0])} cy={f(p.a[1])} r="1.3" fill="currentColor" opacity="0.75" />
      ))}
    </svg>
  );
}
