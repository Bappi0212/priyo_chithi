import { useId } from "react";
import { DECORATIVE, cubicAt, f, range, xy, type Point } from "@/components/ornaments/geometry";
import { cn } from "@/lib/utils";

export interface FairyLightsProps {
  /** Number of bulbs along the string. */
  count?: number;
  /** Turn the twinkle off. */
  still?: boolean;
  className?: string;
}

/**
 * A string of warm fairy lights swagging across its container — the
 * evening counterpart of the bunting garland. Drawn in `currentColor`; the
 * bulbs glow and twinkle out of step.
 */
export function FairyLights({ count = 13, still = false, className }: FairyLightsProps) {
  const glowId = `${useId().replace(/[^a-zA-Z0-9_-]/g, "")}-glow`;
  const width = count * 24 + 16;
  const sag = Math.min(30, count * 2.1);
  const rope: [Point, Point, Point, Point] = [
    [2, 3],
    [width * 0.3, 3 + sag * 1.33],
    [width * 0.7, 3 + sag * 1.33],
    [width - 2, 3],
  ];
  const bulbs = range(count).map((i) => {
    const t = (i + 0.5) / count;
    const at = cubicAt(...rope, t);
    const drop = 5 + (i % 3) * 2.5;
    return {
      key: i,
      at,
      bulb: [at[0], at[1] + drop] as Point,
      // Deterministic, out-of-step twinkle.
      delay: ((i * 7) % 11) * 0.37,
      duration: 2.4 + ((i * 5) % 7) * 0.32,
    };
  });

  return (
    <svg
      {...DECORATIVE}
      viewBox={`0 0 ${f(width)} ${f(sag + 22)}`}
      width="100%"
      fill="none"
      className={cn("block h-auto w-full shrink-0", className)}
    >
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="currentColor" stopOpacity="0.18" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path
        d={`M${xy(rope[0])}C${xy(rope[1])} ${xy(rope[2])} ${xy(rope[3])}`}
        stroke="currentColor"
        strokeWidth="0.8"
        opacity="0.55"
      />
      {bulbs.map((b) => (
        <g key={b.key}>
          <path d={`M${xy(b.at)}L${xy(b.bulb)}`} stroke="currentColor" strokeWidth="0.6" opacity="0.5" />
          <g
            className={cn(!still && "animate-twinkle")}
            style={{ animationDelay: `${f(b.delay)}s`, animationDuration: `${f(b.duration)}s` }}
          >
            <circle cx={f(b.bulb[0])} cy={f(b.bulb[1] + 2.4)} r="8" fill={`url(#${glowId})`} />
            <ellipse cx={f(b.bulb[0])} cy={f(b.bulb[1] + 2.4)} rx="2" ry="2.6" fill="currentColor" />
            <ellipse cx={f(b.bulb[0] - 0.6)} cy={f(b.bulb[1] + 1.6)} rx="0.6" ry="0.9" fill="#fff" opacity="0.7" />
          </g>
        </g>
      ))}
    </svg>
  );
}
