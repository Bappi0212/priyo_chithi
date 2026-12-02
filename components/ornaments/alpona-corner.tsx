import { cn } from "@/lib/utils";
import {
  DECORATIVE,
  HAIRLINE,
  type Point,
  arc,
  crossing,
  dotted,
  leaf,
  mapCubic,
  mirrorX,
  petal,
  petalEdge,
  petalTip,
  rotate,
  scallops,
  sweep,
  volute,
  xy,
} from "./geometry";

export interface AlponaCornerProps {
  /** `classic` is the full lotus fan with creepers; `fine` is a lighter fan for small cards. */
  variant?: "classic" | "fine";
  /** Rendered width and height (px or any CSS length). Classes such as `size-24` override it. */
  size?: number | string;
  /** Hairline weight in CSS px — constant at every size. */
  strokeWidth?: number;
  className?: string;
}

/** Reflection across the corner's diagonal: turns the top-edge creeper into the left-edge one. */
const ACROSS_DIAGONAL = "matrix(0 1 1 0 0 0)";

/* ------------------------------------------------------------------ *
 * Classic — drawn in a 160 box, fan centred 6 units in from the corner
 * ------------------------------------------------------------------ */

const FAN = [103, 135, 167];
const FAN_EDGE = petalEdge(8.5, 39, 5.6);
const FAN_PETAL = `${petal(8.5, 39, 5.6)}M0 -15V-29`;
const FAN_BEHIND = petalEdge(11, 45.5, 6.4);
const FAN_BEHIND_TIP = petalTip(
  FAN_BEHIND,
  crossing(
    FAN_BEHIND,
    mapCubic(mapCubic(FAN_EDGE, mirrorX), (point) => rotate(point, 16)),
  ),
);

/* Rays rise from the valleys of the scallop band, longest on the diagonal. */
const RAYS: ReadonlyArray<readonly [deg: number, tip: number]> = [
  [105, 73],
  [120, 79],
  [135, 87],
  [150, 79],
  [165, 73],
];
const ray = (tip: number) =>
  `${petal(55, tip, 4.9, { belly: 0.92, point: 0.5 })}M0 -62.5V${-(tip - 9)}`;

/* Creeper along the top edge (coordinates relative to the fan centre). */
const STEM_A: Point = [55, 0];
const STEM_B: Point = [80, 8.5];
const STEM_C: Point = [102, 3.5];
const STEM_D: Point = [121, 3.2];
const CREEPER =
  `M${xy(STEM_A)}${sweep(STEM_A, 90, STEM_B, 108, 0.4)}` +
  `${sweep(STEM_B, 108, STEM_C, 72, 0.4)}${sweep(STEM_C, 72, STEM_D, 98, 0.4)}` +
  volute(STEM_D, 98, 6.4, 6) +
  // A side shoot that leaves the first wave and curls back on itself.
  `M67 2.2${sweep([67, 2.2], 118, [74.5, 15.5], 178, 0.42)}` +
  volute([74.5, 15.5], 178, 4.3, 5, false) +
  leaf([90, 7.6], 148, 11.5, 2.5, 0.5) +
  leaf([109, 2.8], 142, 9, 2.1, 0.5);
const CREEPER_BEADS = "M133 0H148";

/* ------------------------------------------------------------------ *
 * Fine — drawn in a 96 box
 * ------------------------------------------------------------------ */

const FINE_PETAL = `${petal(7.5, 31, 4.9)}M0 -13V-23`;
const FINE_STEM_A: Point = [41, 0];
const FINE_STEM_B: Point = [62, 4.2];
const FINE_CREEPER =
  `M${xy(FINE_STEM_A)}${sweep(FINE_STEM_A, 90, FINE_STEM_B, 100, 0.42)}` +
  volute(FINE_STEM_B, 100, 5, 6);
const FINE_BEADS = "M73 0H84";

/**
 * The signature corner: a quarter lotus fan in the corner with creeper
 * tendrils running out along both edges. Drawn for the top-left corner —
 * flip it with `-scale-x-100` / `-scale-y-100` for the other three, or use
 * {@link AlponaCorners}. Colour comes from `currentColor`.
 */
export function AlponaCorner({
  variant = "classic",
  size,
  strokeWidth = 1,
  className,
}: AlponaCornerProps) {
  const fine = variant === "fine";
  const box = fine ? 96 : 160;
  const dimension = size ?? (fine ? 64 : 140);

  return (
    <svg
      {...DECORATIVE}
      viewBox={`0 0 ${box} ${box}`}
      width={dimension}
      height={dimension}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
    >
      {fine ? (
        <g transform="translate(5 5)">
          <g className={HAIRLINE} strokeWidth={strokeWidth}>
            <path d={`${arc(6, 90, 180)}M0 0H41M0 0V41${arc(35, 90, 180)}`} />
            {FAN.map((deg) => (
              <path key={deg} d={FINE_PETAL} transform={`rotate(${deg})`} />
            ))}
            <path d={FINE_CREEPER} />
            <path d={FINE_CREEPER} transform={ACROSS_DIAGONAL} />
          </g>
          <circle r="2" fill="currentColor" stroke="none" />
          <path {...dotted(arc(41, 97.5, 172.5), 6, 2.1)} />
          <path {...dotted(FINE_BEADS, 3, 1.7)} />
          <path {...dotted(FINE_BEADS, 3, 1.7)} transform={ACROSS_DIAGONAL} />
        </g>
      ) : (
        <g transform="translate(6 6)">
          <g className={HAIRLINE} strokeWidth={strokeWidth}>
            <path
              d={`${arc(6.5, 90, 180)}M0 0H55M0 0V55${arc(48.5, 90, 180)}${arc(55, 90, 180)}${scallops(55, 6, 6.4, 90, 180)}`}
            />
            {FAN.map((deg) => (
              <path key={deg} d={FAN_PETAL} transform={`rotate(${deg})`} />
            ))}
            <path d={FAN_BEHIND_TIP} transform="rotate(119)" />
            <path d={FAN_BEHIND_TIP} transform="rotate(151)" />
            {RAYS.map(([deg, tip]) => (
              <path key={deg} d={ray(tip)} transform={`rotate(${deg})`} />
            ))}
            <path d={CREEPER} />
            <path d={CREEPER} transform={ACROSS_DIAGONAL} />
          </g>
          <circle r="2.2" fill="currentColor" stroke="none" />
          <path {...dotted(arc(51.75, 93.75, 176.25), 12, 1.6)} />
          <path {...dotted(arc(58.6, 97.5, 172.5), 6, 2)} />
          {RAYS.map(([deg, tip]) => (
            <circle
              key={deg}
              cy={-(tip + 4.2)}
              r="1.15"
              fill="currentColor"
              stroke="none"
              transform={`rotate(${deg})`}
            />
          ))}
          <path {...dotted(CREEPER_BEADS, 3, 2.1)} />
          <path {...dotted(CREEPER_BEADS, 3, 2.1)} transform={ACROSS_DIAGONAL} />
        </g>
      )}
    </svg>
  );
}

export interface AlponaCornersProps extends AlponaCornerProps {
  /** Distance of each corner from the parent's edge, in px. */
  inset?: number;
}

const CORNER_PLACEMENT = [
  { key: "tl", flip: "", style: (i: number) => ({ top: i, left: i }) },
  { key: "tr", flip: "-scale-x-100", style: (i: number) => ({ top: i, right: i }) },
  { key: "bl", flip: "-scale-y-100", style: (i: number) => ({ bottom: i, left: i }) },
  { key: "br", flip: "-scale-100", style: (i: number) => ({ bottom: i, right: i }) },
] as const;

/**
 * All four corners at once. Renders an absolutely positioned, click-through
 * layer that fills the nearest positioned ancestor (give the parent
 * `relative`). `className` colours the ornaments and may hide or resize the
 * layer responsively.
 */
export function AlponaCorners({
  inset = 0,
  className,
  ...corner
}: AlponaCornersProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      {CORNER_PLACEMENT.map(({ key, flip, style }) => (
        <div key={key} className="absolute flex" style={style(inset)}>
          <AlponaCorner {...corner} className={flip} />
        </div>
      ))}
    </div>
  );
}
