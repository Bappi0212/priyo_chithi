import type { CSSProperties } from "react";
import { ThemeOrnament, type JamdaniVariant } from "@/components/ornaments";
import type { OrnamentStyle } from "@/lib/themes";
import { cn } from "@/lib/utils";

/** House easing for every wedding entrance. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Re-points the text and hairline tokens for content that sits on a
 * primary-coloured band, so kit components (Countdown, headings) written
 * for the page base read as ivory and gold there. Apply it to an element
 * *inside* the band: it also re-maps `--inv-primary`, which the band's own
 * background must not pick up.
 */
export const ON_PRIMARY_TOKENS = {
  "--inv-ink": "var(--inv-on-primary)",
  "--inv-muted": "color-mix(in oklab, var(--inv-on-primary) 76%, transparent)",
  "--inv-line": "color-mix(in oklab, var(--inv-accent-soft) 40%, transparent)",
  "--inv-primary": "var(--inv-accent-soft)",
  "--inv-accent": "var(--inv-accent-soft)",
} as CSSProperties;

/** Mihrab-like arch window (3:4) — the same geometry as the kit's portrait frames. */
export const ARCH_FRAME =
  "aspect-[3/4] rounded-tl-[50%_37.5%] rounded-tr-[50%_37.5%] rounded-b-[7%_5.25%]";
export const ARCH_INNER = "rounded-tl-[50%_36.5%] rounded-tr-[50%_36.5%] rounded-b-[5%_4%]";

/** Section rhythm shared by every band of the page. */
export const SECTION_PAD = "px-4 py-20 sm:px-6 sm:py-24 lg:py-28";

/** The woven Jamdani motif that suits a theme: stepped diamonds for alpona, flowers for floral. */
export function jamdaniFor(ornament: OrnamentStyle): JamdaniVariant {
  return ornament === "floral" ? "butidar" : "diamond";
}

/** True when a string has visible content. */
export function filled(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

interface PrimaryGroundProps {
  ornament: OrnamentStyle;
  /** Seeds the faint backdrop so two bands on one page differ. */
  seed?: number;
  /** Positions the backdrop layer, e.g. `-bottom-full` to centre the rosette on the lower edge. */
  backdropClassName?: string;
  className?: string;
}

/**
 * The jewel-toned ground of the hero and the countdown band: a radial
 * primary glow, the theme's faint rosette and a hand-made paper grain.
 * Fills its positioned parent and sits behind the content.
 */
export function PrimaryGround({ ornament, seed = 1, backdropClassName, className }: PrimaryGroundProps) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 -z-10", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(140%_70%_at_50%_22%,var(--inv-primary)_0%,var(--inv-primary-deep)_82%)]" />
      <ThemeOrnament
        ornament={ornament}
        tone="dark"
        placement="backdrop"
        seed={seed}
        className={cn("text-inv-accent-soft", backdropClassName)}
      />
      <div className="absolute inset-0 bg-paper opacity-70 mix-blend-soft-light" />
    </div>
  );
}

interface CornerSetProps {
  ornament: OrnamentStyle;
  /** Size utility for each corner piece, e.g. `size-16 sm:size-24`. */
  sizeClassName: string;
  /** Which corners to draw. Defaults to all four. */
  corners?: ReadonlyArray<"tl" | "tr" | "bl" | "br">;
  /** Inset utility placing the set in its ancestor, e.g. `-inset-2` to sit just outside a frame. */
  insetClassName?: string;
  className?: string;
}

const CORNER_POSITIONS = {
  tl: { place: "top-0 left-0", flip: "" },
  tr: { place: "top-0 right-0", flip: "-scale-x-100" },
  bl: { place: "bottom-0 left-0", flip: "-scale-y-100" },
  br: { place: "right-0 bottom-0", flip: "-scale-100" },
} as const;

const ALL_CORNERS = ["tl", "tr", "bl", "br"] as const;

/**
 * The theme's corner ornament (alpona fan or jasmine spray) mirrored into
 * the requested corners of the nearest positioned ancestor. `className`
 * sets the colour.
 */
export function CornerSet({
  ornament,
  sizeClassName,
  corners = ALL_CORNERS,
  insetClassName = "inset-0",
  className,
}: CornerSetProps) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute", insetClassName, className)}>
      {corners.map((corner) => {
        const { place, flip } = CORNER_POSITIONS[corner];
        return (
          <div key={corner} className={cn("absolute flex", place, flip)}>
            <ThemeOrnament
              ornament={ornament}
              tone="light"
              placement="corner"
              // Important: ThemeOrnament applies its own accent colour, which a plain
              // `text-current` would not override (cn() does not merge utilities).
              className={cn("text-current!", sizeClassName)}
            />
          </div>
        );
      })}
    </div>
  );
}
