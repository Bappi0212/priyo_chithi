import { useId, type CSSProperties, type ReactNode } from "react";
import { dotRing, polar, range, xy, type Point } from "@/components/ornaments/geometry";
import { cn, seededRandom } from "@/lib/utils";

/*
 * The wax edge is computed once: a circle perturbed by a few low harmonics,
 * three soft bulges where the wax pooled, and a little seeded jitter, then
 * smoothed into a closed Catmull-Rom spline. Every seal on the site shares
 * this exact silhouette, like seals pressed from one stick of wax.
 */
function waxEdge(): string {
  const random = seededRandom(1971);
  const count = 44;
  const bulges = [34, 151, 248];
  const points: Point[] = range(count).map((i) => {
    const deg = (i * 360) / count;
    const t = (deg * Math.PI) / 180;
    const pooled = bulges.reduce((sum, at) => {
      const delta = ((deg - at + 540) % 360) - 180;
      return sum + 2.3 * Math.exp(-((delta / 11) ** 2));
    }, 0);
    const radius =
      44.6 +
      1.1 * Math.sin(3 * t + 0.6) +
      0.7 * Math.sin(5 * t + 2.1) +
      0.35 * Math.sin(11 * t + 0.3) +
      pooled +
      (random() - 0.5) * 0.9;
    return polar(radius, deg);
  });
  let d = `M${xy(points[0])}`;
  for (let i = 0; i < count; i += 1) {
    const p0 = points[(i - 1 + count) % count];
    const p1 = points[i];
    const p2 = points[(i + 1) % count];
    const p3 = points[(i + 2) % count];
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${xy(c1)} ${xy(c2)} ${xy(p2)}`;
  }
  return `${d}Z`;
}

const EDGE = waxEdge();
const BEADS = dotRing(30.4, 40, 1.15);

const TONES = {
  /* Theme tokens, falling back to brand gold outside an invitation page. */
  theme: { wax: "var(--inv-seal, #C8A252)", ink: "var(--inv-on-seal, #4A0E1C)" },
  /* Deep maroon wax with a gold impression — the Priyo Chithi house seal. */
  brand: { wax: "#6A1830", ink: "#E2C275" },
} as const;

export interface WaxSealProps {
  /** Diameter in px. */
  size?: number;
  /** `theme` uses the invitation's --inv-seal / --inv-on-seal; `brand` is maroon wax with a gold impression. */
  tone?: keyof typeof TONES;
  /** Adds a slow moving highlight across the wax. */
  shimmer?: boolean;
  /** Glyph pressed into the centre: a Bengali letter, a monogram or an icon. Text inherits a serif face sized to the seal. */
  children?: ReactNode;
  className?: string;
}

/**
 * Pressed wax seal with an organic edge, a domed body, a debossed stamp
 * with a beaded rim and a soft specular highlight. Purely visual — wrap it
 * in a button where it needs to be interactive.
 */
export function WaxSeal({
  size = 96,
  tone = "theme",
  shimmer = false,
  children,
  className,
}: WaxSealProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const body = `${uid}-body`;
  const rim = `${uid}-rim`;
  const well = `${uid}-well`;
  const gloss = `${uid}-gloss`;
  const { wax, ink } = TONES[tone];

  const style = {
    width: size,
    height: size,
    fontSize: size * 0.36,
    color: ink,
    filter: `drop-shadow(0 ${f1(size * 0.035)}px ${f1(size * 0.045)}px rgb(30 8 12 / 0.32))`,
  } satisfies CSSProperties;

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center font-serif leading-none select-none",
        className,
      )}
      style={style}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="-50 -50 100 100"
        className="absolute inset-0 size-full overflow-visible"
      >
        <defs>
          <radialGradient id={body} cx="0.36" cy="0.3" r="0.78">
            <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
            <stop offset="0.38" stopColor="#fff" stopOpacity="0.06" />
            <stop offset="0.7" stopColor="#000" stopOpacity="0.04" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </radialGradient>
          <linearGradient id={rim} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
            <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.6" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.38" />
          </linearGradient>
          <linearGradient id={well} x1="0.2" y1="0.1" x2="0.8" y2="0.9">
            <stop offset="0" stopColor="#000" stopOpacity="0.42" />
            <stop offset="0.5" stopColor="#000" stopOpacity="0.05" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.55" />
          </linearGradient>
          <radialGradient id={gloss}>
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Wax body: flat colour, then the dome's light and shade, then the rolled edge. */}
        <path d={EDGE} fill={wax} />
        <path d={EDGE} fill={`url(#${body})`} />
        <path d={EDGE} fill="none" stroke={`url(#${rim})`} strokeWidth="2.2" />
        <path
          d={EDGE}
          fill="none"
          stroke="#000"
          strokeOpacity="0.12"
          strokeWidth="0.6"
          transform="scale(0.955)"
        />

        {/* The stamp's well: slightly sunken, shaded on the upper-left wall. */}
        <circle r="34.5" fill="#000" fillOpacity="0.07" />
        <circle r="34.5" fill="none" stroke={`url(#${well})`} strokeWidth="2.6" />
        <circle r="27.6" fill="none" stroke={ink} strokeOpacity="0.38" strokeWidth="0.55" />
        <path {...BEADS} stroke={ink} strokeOpacity="0.5" />

        <ellipse
          cx="-16"
          cy="-27"
          rx="12"
          ry="4.6"
          fill={`url(#${gloss})`}
          transform="rotate(-32 -16 -27)"
        />
      </svg>

      {shimmer && (
        <span
          aria-hidden="true"
          className="shimmer-gold pointer-events-none absolute inset-[7%] rounded-full opacity-70 mix-blend-soft-light"
        />
      )}

      {/* Debossed glyph: shadow on its upper edge, catch-light on its lower edge. */}
      <span className="relative grid place-items-center [filter:drop-shadow(0_-0.6px_0_rgb(0_0_0/0.35))_drop-shadow(0_0.8px_0_rgb(255_255_255/0.32))]">
        {children}
      </span>
    </span>
  );
}

function f1(value: number): string {
  return value.toFixed(1);
}
