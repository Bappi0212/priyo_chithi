import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { svgUrl } from "./geometry";

/*
 * Jamdani motifs are woven, so they are drawn on a thread grid: every motif
 * is a set of square "picks" (cells) with a hair of gap between them, which
 * reads as weave at band heights of 14–32px. A tile is 12 cells wide and 11
 * tall; the main motif sits on column 6 and a small filler on column 0, so
 * the band repeats seamlessly. Tiles are rendered as CSS masks over
 * `currentColor`, which keeps the markup tiny however long the band is.
 */

export type JamdaniVariant = "diamond" | "butidar";

type Cell = readonly [col: number, row: number];

const COLS = 12;
const ROWS = 11;
const PICK = 0.8;

/** Cells mirrored onto the bottom half of the band (row r → row 10 − r). */
function mirrorRows(cells: readonly Cell[]): Cell[] {
  return cells.flatMap(([c, r]) => (r === 5 ? [[c, r] as const] : [[c, r] as const, [c, ROWS - 1 - r] as const]));
}

/** Rhombus ring of cells |dc| + |dr| = radius around a centre cell. */
function rhombus(cc: number, cr: number, radius: number): Cell[] {
  const cells: Cell[] = [];
  for (let dc = -radius; dc <= radius; dc += 1) {
    const dr = radius - Math.abs(dc);
    cells.push([cc + dc, cr - dr]);
    if (dr !== 0) cells.push([cc + dc, cr + dr]);
  }
  return cells;
}

const EDGE_DOTS: Cell[] = [0, 2, 4, 6, 8, 10].map((c) => [c, 1] as const);

/* Diamond: stepped rhombus with a solid eye, saw-tooth teeth from both edges, a cross between. */
const DIAMOND_CELLS: Cell[] = [
  ...mirrorRows([
    ...EDGE_DOTS,
    [2, 2], [3, 2], [4, 2], [8, 2], [9, 2], [10, 2],
    [3, 3], [9, 3],
  ]),
  ...rhombus(6, 5, 2),
  [6, 5],
  [0, 4], [0, 5], [0, 6], [1, 5], [11, 5],
];

/* Butidar: a small woven flower (buti) with four corner seeds, a single seed between. */
const BUTIDAR_CELLS: Cell[] = [
  ...mirrorRows(EDGE_DOTS),
  [6, 3], [6, 4], [6, 5], [6, 6], [6, 7],
  [4, 5], [5, 5], [7, 5], [8, 5],
  [4, 3], [8, 3], [4, 7], [8, 7],
  [0, 5],
];

const CELLS: Record<JamdaniVariant, Cell[]> = {
  diamond: DIAMOND_CELLS,
  butidar: BUTIDAR_CELLS,
};

function picks(cells: readonly Cell[]): string {
  const inset = (1 - PICK) / 2;
  return cells
    .map(([c, r]) => `M${c + inset} ${r + inset}h${PICK}v${PICK}h-${PICK}z`)
    .join("");
}

/** The two solid selvedge threads along the band's edges. */
const SELVEDGE = `M0 0.15h${COLS}v0.7h-${COLS}zM0 ${ROWS - 0.85}h${COLS}v0.7h-${COLS}z`;

function tile(variant: JamdaniVariant, vertical: boolean): string {
  const d = SELVEDGE + picks(CELLS[variant]);
  const [w, h] = vertical ? [ROWS, COLS] : [COLS, ROWS];
  const body = vertical
    ? `<path transform='matrix(0 1 1 0 0 0)' d='${d}'/>`
    : `<path d='${d}'/>`;
  return svgUrl(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' shape-rendering='crispEdges'>${body}</svg>`,
  );
}

/** Corner block for frames: a boxed stepped diamond where two bands meet. */
const CORNER_TILE = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${ROWS} ${ROWS}' shape-rendering='crispEdges'><path d='M0.15 0.15h10.7v10.7h-10.7zM0.85 0.85v9.3h9.3v-9.3z${picks([
    ...rhombus(5, 5, 3),
    ...rhombus(5, 5, 1),
    [5, 5],
  ])}'/></svg>`,
);

const TILES: Record<JamdaniVariant, { across: string; down: string }> = {
  diamond: { across: tile("diamond", false), down: tile("diamond", true) },
  butidar: { across: tile("butidar", false), down: tile("butidar", true) },
};

function maskStyle(image: string, size: string, repeat: string): CSSProperties {
  return {
    backgroundColor: "currentColor",
    maskImage: image,
    WebkitMaskImage: image,
    maskSize: size,
    WebkitMaskSize: size,
    maskRepeat: repeat,
    WebkitMaskRepeat: repeat,
    maskPosition: "center",
    WebkitMaskPosition: "center",
  };
}

export interface JamdaniBorderProps {
  /** Woven motif: stepped `diamond`s with saw-tooth edges, or `butidar` flowers. */
  variant?: JamdaniVariant;
  /** Band height in px; the motifs scale with it (16–28 reads best). */
  height?: number;
  className?: string;
}

/**
 * A Jamdani woven band that stretches to any width. Motifs repeat a whole
 * number of times so both ends finish cleanly. Colour comes from
 * `currentColor`.
 */
export function JamdaniBorder({
  variant = "diamond",
  height = 20,
  className,
}: JamdaniBorderProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("w-full shrink-0", className)}
      style={{
        height,
        ...maskStyle(TILES[variant].across, "auto 100%", "round no-repeat"),
      }}
    />
  );
}

export interface JamdaniFrameProps {
  variant?: JamdaniVariant;
  /** Band thickness in px. */
  band?: number;
  /** Space between the band and the content, in px. */
  gap?: number;
  /** Colours the woven frame (e.g. `text-inv-accent`), independent of the content. */
  ornamentClassName?: string;
  className?: string;
  children?: ReactNode;
}

/**
 * Rectangular Jamdani frame around its children: four woven bands meeting
 * in boxed diamond corner blocks.
 */
export function JamdaniFrame({
  variant = "diamond",
  band = 18,
  gap = 16,
  ornamentClassName,
  className,
  children,
}: JamdaniFrameProps) {
  const across = maskStyle(TILES[variant].across, "auto 100%", "round no-repeat");
  const down = maskStyle(TILES[variant].down, "100% auto", "no-repeat round");
  const corner = maskStyle(CORNER_TILE, "100% 100%", "no-repeat");
  // Bands stop a hair short of the corner blocks so the selvedges never overlap.
  const run = band + 2;

  return (
    <div className={cn("relative", className)} style={{ padding: band + gap }}>
      <div
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0", ornamentClassName)}
      >
        <div className="absolute top-0" style={{ left: run, right: run, height: band, ...across }} />
        <div className="absolute bottom-0" style={{ left: run, right: run, height: band, ...across }} />
        <div className="absolute left-0" style={{ top: run, bottom: run, width: band, ...down }} />
        <div className="absolute right-0" style={{ top: run, bottom: run, width: band, ...down }} />
        <div className="absolute top-0 left-0" style={{ width: band, height: band, ...corner }} />
        <div className="absolute top-0 right-0" style={{ width: band, height: band, ...corner }} />
        <div className="absolute bottom-0 left-0" style={{ width: band, height: band, ...corner }} />
        <div className="absolute right-0 bottom-0" style={{ width: band, height: band, ...corner }} />
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
