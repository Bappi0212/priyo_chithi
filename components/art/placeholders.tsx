import { AlponaRosette } from "@/components/ornaments/alpona-rosette";
import {
  DECORATIVE,
  HAIRLINE,
  svgUrl,
} from "@/components/ornaments/geometry";
import { LotusMotif } from "@/components/ornaments/motifs";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ *
 * PortraitPlaceholder
 * ------------------------------------------------------------------ */

const SHAPE = {
  /* A true semicircular head on a 3:4 panel: horizontal radius 50%, vertical 37.5%. */
  arch: {
    frame: "aspect-[3/4] rounded-tl-[50%_37.5%] rounded-tr-[50%_37.5%] rounded-b-[7%_5.25%]",
    inner: "rounded-tl-[50%_36.5%] rounded-tr-[50%_36.5%] rounded-b-[5%_4%]",
  },
  circle: { frame: "aspect-square rounded-full", inner: "rounded-full" },
  rounded: { frame: "aspect-[4/5] rounded-[1.75rem]", inner: "rounded-[1.25rem]" },
} as const;

export interface PortraitPlaceholderProps {
  /** The person's initial — one grapheme, Bengali or Latin. */
  initial: string;
  /** `arch` (3:4, a mihrab-like window), `circle` (1:1) or `rounded` (4:5). */
  shape?: keyof typeof SHAPE;
  /** `soft` sits quietly on the page base; `rich` is a jewel-toned panel in the theme's primary colour. */
  variant?: "soft" | "rich";
  className?: string;
}

/**
 * Shown where a portrait or cover photo has not been uploaded: an arch,
 * circle or rounded panel in the invitation's colours with a faint alpona
 * rosette, a double gold hairline and the person's initial set in the
 * Bengali serif. Width comes from the parent; the shape sets the height.
 */
export function PortraitPlaceholder({
  initial,
  shape = "arch",
  variant = "soft",
  className,
}: PortraitPlaceholderProps) {
  const { frame, inner } = SHAPE[shape];
  const rich = variant === "rich";
  return (
    <div
      className={cn(
        "@container relative isolate w-full overflow-hidden shadow-[inset_0_0_0_1px_var(--inv-line)]",
        frame,
        rich
          ? "bg-[radial-gradient(120%_90%_at_50%_30%,var(--inv-primary)_0%,var(--inv-primary-deep)_100%)]"
          : "bg-[radial-gradient(120%_90%_at_50%_32%,var(--inv-surface)_0%,var(--inv-base-2)_100%)]",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 grid place-items-center",
          rich ? "text-inv-accent-soft" : "text-inv-accent",
        )}
      >
        <AlponaRosette
          className={cn("h-auto w-[118%] max-w-none", rich ? "opacity-25" : "opacity-[0.22]")}
        />
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-[5%] border",
          inner,
          rich ? "border-inv-accent-soft/50" : "border-inv-accent/45",
        )}
      >
        <div className={cn("absolute inset-[3%] border", inner, rich ? "border-inv-accent-soft/25" : "border-inv-accent/25")} />
      </div>
      <div className="absolute inset-0 grid place-items-center">
        <div
          aria-hidden="true"
          className={cn(
            "absolute aspect-square w-[62%] rounded-full",
            rich
              ? "bg-[radial-gradient(closest-side,var(--inv-primary)_45%,transparent)]"
              : "bg-[radial-gradient(closest-side,var(--inv-surface)_45%,transparent)]",
          )}
        />
        <div className="relative flex flex-col items-center">
          <span
            className={cn(
              "font-serif text-[34cqw] leading-[1.4] font-semibold",
              rich ? "text-inv-on-primary" : "text-inv-primary",
            )}
          >
            {initial}
          </span>
          <LotusMotif
            className={cn("-mt-[2cqw] h-auto w-[16cqw]", rich ? "text-inv-accent-soft" : "text-inv-accent")}
          />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * PhotoPlaceholder
 * ------------------------------------------------------------------ */

/* A Jamdani-style lattice of small rhombi and seeds, tiled as a mask. */
const LATTICE = svgUrl(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28' fill='none' stroke='#000' stroke-width='0.7'><path d='M14 3L25 14L14 25L3 14Z'/><path d='M14 10.5L17.5 14L14 17.5L10.5 14Z' fill='#000' stroke='none'/><circle cx='0' cy='0' r='1.3' fill='#000' stroke='none'/><circle cx='28' cy='0' r='1.3' fill='#000' stroke='none'/><circle cx='0' cy='28' r='1.3' fill='#000' stroke='none'/><circle cx='28' cy='28' r='1.3' fill='#000' stroke='none'/></svg>",
);

export interface PhotoPlaceholderProps {
  /** Announced to screen readers; omit to keep the panel decorative. */
  label?: string;
  className?: string;
}

/**
 * Stand-in for a gallery photo that has not been uploaded yet: a softly
 * patterned panel with a small lotus at its centre. Size and aspect ratio
 * come from the parent (it fills it).
 */
export function PhotoPlaceholder({ label, className }: PhotoPlaceholderProps) {
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        "relative grid size-full place-items-center overflow-hidden bg-inv-base-2",
        className,
      )}
    >
      <div
        className="absolute inset-0 text-inv-accent opacity-[0.16]"
        style={{
          backgroundColor: "currentColor",
          maskImage: LATTICE,
          WebkitMaskImage: LATTICE,
          maskSize: "28px 28px",
          WebkitMaskSize: "28px 28px",
          maskPosition: "center",
          WebkitMaskPosition: "center",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(closest-side,var(--inv-base-2)_35%,transparent_100%)]" />
      <div className="relative grid size-16 place-items-center rounded-full border border-inv-accent/40 bg-inv-surface/70 text-inv-accent">
        <LotusMotif size={34} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * CoupleMonogram
 * ------------------------------------------------------------------ */

/*
 * The joining flourish: an endless knot (two loops crossing at a seed dot),
 * the alpona sign for a bond that has no end, with rice-paste dots trailing
 * from both loops. Drawn in a 72 × 32 box.
 */
const KNOT =
  "M36 16C41 7.6 54 6.4 57 16C54 25.6 41 24.4 36 16C31 7.6 18 6.4 15 16C18 25.6 31 24.4 36 16Z";
const KNOT_INNER =
  "M36 16C40.4 11.2 49.6 10.6 51.4 16C49.6 21.4 40.4 20.8 36 16C31.6 11.2 22.4 10.6 20.6 16C22.4 21.4 31.6 20.8 36 16Z";

export interface CoupleMonogramProps {
  /** First initial (e.g. the bride's), one grapheme. */
  first: string;
  /** Second initial (e.g. the groom's), one grapheme. */
  second: string;
  /** Letter size in px; the flourish and ring scale with it. */
  size?: number;
  /** Encircle the monogram with a fine double ring. */
  ring?: boolean;
  className?: string;
}

/**
 * Two initials joined by an alpona flourish in place of an ampersand, for
 * the wedding envelope and hero when there is no couple photo. Letters and
 * flourish inherit `currentColor`.
 */
export function CoupleMonogram({ first, second, size = 64, ring = false, className }: CoupleMonogramProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center font-serif leading-[1.4]",
        ring && "aspect-square rounded-full",
        className,
      )}
      style={{ fontSize: size, padding: ring ? size * 0.32 : undefined }}
    >
      {ring && (
        <span aria-hidden="true" className="absolute inset-0 rounded-full border border-current opacity-50">
          <span className="absolute inset-[0.08em] rounded-full border border-current opacity-60" />
        </span>
      )}
      <span>{first}</span>
      <span className="sr-only"> ও </span>
      <svg
        {...DECORATIVE}
        viewBox="0 0 72 32"
        fill="none"
        stroke="currentColor"
        className="mx-[0.1em] h-[0.5em] w-auto shrink-0 opacity-85"
      >
        <g className={HAIRLINE} strokeWidth="1.25">
          <path d={KNOT} />
          <path d={KNOT_INNER} opacity="0.55" />
        </g>
        <g fill="currentColor">
          <circle cx="36" cy="16" r="2.3" />
          <circle cx="10" cy="16" r="1.6" />
          <circle cx="4.6" cy="16" r="1" />
          <circle cx="62" cy="16" r="1.6" />
          <circle cx="67.4" cy="16" r="1" />
        </g>
      </svg>
      <span>{second}</span>
    </span>
  );
}
