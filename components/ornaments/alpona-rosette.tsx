import { cn } from "@/lib/utils";
import {
  DECORATIVE,
  HAIRLINE,
  crossing,
  dotRing,
  mapCubic,
  mirrorX,
  petal,
  petalEdge,
  petalTip,
  range,
  rotate,
  scallops,
} from "./geometry";

export interface AlponaRosetteProps {
  /** `simple` is the lotus heart alone; `rich` adds the scalloped band and the crown of rays. */
  density?: "simple" | "rich";
  /** Rendered diameter (px or any CSS length). Classes such as `size-64` override it. */
  size?: number | string;
  /** Hairline weight in CSS px — constant at every size. */
  strokeWidth?: number;
  className?: string;
}

/* Heart: eight lotus petals, each with an inner echo, and the row behind peeking between them. */
const HEART = petalEdge(10.5, 41, 8.2);
const HEART_PETAL = `${petal(10.5, 41, 8.2)}${petal(17, 34, 3.7, { point: 0.4 })}`;
const BEHIND = petalEdge(13, 49.5, 9.4);
const BEHIND_TIP = petalTip(
  BEHIND,
  crossing(
    BEHIND,
    mapCubic(mapCubic(HEART, mirrorX), (point) => rotate(point, 22.5)),
  ),
);

/* Crown: sixteen lance-shaped rays rising from the valleys of the scallop band. */
const RAY = `${petal(60.5, 91.5, 6.2, { belly: 0.92, point: 0.5 })}M0 -70.5V-82`;

const EIGHT = range(8).map((i) => i * 45);
const SIXTEEN = range(16).map((i) => i * 22.5);

/**
 * Circular alpona mandala: a lotus heart ringed by beads, scallops and a
 * crown of rays. Use it large and faint behind a hero, or small inside a
 * seal. Colour comes from `currentColor`.
 */
export function AlponaRosette({
  density = "rich",
  size = 240,
  strokeWidth = 1,
  className,
}: AlponaRosetteProps) {
  const rich = density === "rich";
  const extent = rich ? 100 : 60;

  return (
    <svg
      {...DECORATIVE}
      viewBox={`${-extent} ${-extent} ${extent * 2} ${extent * 2}`}
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
    >
      <g className={HAIRLINE} strokeWidth={strokeWidth}>
        <circle r="6.2" />
        {EIGHT.map((deg) => (
          <path key={deg} d={HEART_PETAL} transform={`rotate(${deg})`} />
        ))}
        {EIGHT.map((deg) => (
          <path key={deg} d={BEHIND_TIP} transform={`rotate(${deg + 22.5})`} />
        ))}
        <circle r="53.5" />
        {rich && (
          <>
            <circle r="60.5" />
            <path d={scallops(60.5, 16, 7.6)} />
            {SIXTEEN.map((deg) => (
              <path key={deg} d={RAY} transform={`rotate(${deg})`} />
            ))}
          </>
        )}
      </g>
      <circle r="2.4" fill="currentColor" stroke="none" />
      <path {...dotRing(57, rich ? 48 : 32, rich ? 1.7 : 2)} />
      {rich && (
        <>
          <path {...dotRing(64.6, 16, 2.3)} transform="rotate(11.25)" />
          <path {...dotRing(96, 16, 2.4)} />
        </>
      )}
    </svg>
  );
}
