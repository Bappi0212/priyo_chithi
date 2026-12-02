import { cn } from "@/lib/utils";

export type BrandTone = "light" | "dark";

/*
 * The mark: a letter in an envelope whose flap is held by a small wax seal
 * pressed with a four-petal alpona blossom, crowned by three rice-paste dots.
 * Drawn on a 48 grid with 2-unit lines so it stays legible down to 20px.
 */
const ENVELOPE = "M8.5 13h31a3.5 3.5 0 0 1 3.5 3.5v19a3.5 3.5 0 0 1-3.5 3.5h-31A3.5 3.5 0 0 1 5 35.5v-19A3.5 3.5 0 0 1 8.5 13Z";
const FLAP = "M6.6 14.6C11.4 16.2 15.8 19.8 19 24.2M29 24.2c3.2-4.4 7.6-8 12.4-9.6";
const FOLDS = "M7 37.4l10.6-8.6M41 37.4l-10.6-8.6";
const BLOSSOM =
  "M24 24.1c.9 1.1 1 2.3 0 3.3-1-1-.9-2.2 0-3.3ZM24 32.9c-.9-1.1-1-2.3 0-3.3 1 1 .9 2.2 0 3.3ZM19.6 28.5c1.1-.9 2.3-1 3.3 0-1 1-2.2.9-3.3 0ZM28.4 28.5c-1.1.9-2.3 1-3.3 0 1-1 2.2-.9 3.3 0Z";

const TONE = {
  light: { line: "text-maroon-900", seal: "fill-gold-500", ink: "fill-maroon-900" },
  dark: { line: "text-gold-300", seal: "fill-gold-300", ink: "fill-maroon-950" },
} as const;

export interface LogoProps {
  /** Rendered size in px. */
  size?: number;
  /** `light` = maroon on light grounds; `dark` = gold on maroon or night grounds. */
  tone?: BrandTone;
  /** Accessible name; omit when the wordmark next to it already names the brand. */
  title?: string;
  className?: string;
}

/** The Priyo Chithi mark: a sealed envelope with an alpona blossom on the seal. */
export function Logo({ size = 40, tone = "light", title, className }: LogoProps) {
  const colours = TONE[tone];
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      className={cn("shrink-0", colours.line, className)}
    >
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d={ENVELOPE} strokeWidth="1.9" />
        <path d={FLAP} strokeWidth="1.9" />
        <path d={FOLDS} strokeWidth="1.2" opacity="0.55" />
      </g>
      <circle cx="24" cy="28.5" r="6.4" className={colours.seal} />
      <circle cx="24" cy="28.5" r="6.4" fill="none" stroke="currentColor" strokeWidth="0.9" />
      <path d={BLOSSOM} className={colours.ink} />
      <g fill="currentColor">
        <circle cx="24" cy="6.4" r="1.45" />
        <circle cx="19" cy="8.1" r="0.95" />
        <circle cx="29" cy="8.1" r="0.95" />
      </g>
    </svg>
  );
}

const WORDMARK_SIZE = {
  sm: { mark: 30, bn: "text-lg", en: "text-[0.6rem]" },
  md: { mark: 40, bn: "text-2xl", en: "text-[0.66rem]" },
  lg: { mark: 64, bn: "text-4xl", en: "text-xs" },
} as const;

export interface LogoWordmarkProps {
  /** `inline`: mark beside the name; `stacked`: mark above a centred name. */
  layout?: "inline" | "stacked";
  tone?: BrandTone;
  size?: keyof typeof WORDMARK_SIZE;
  /** Hide the envelope mark and show the name alone. */
  withMark?: boolean;
  className?: string;
}

/**
 * "প্রিয় চিঠি" in the Bengali serif with "Priyo Chithi" set small and
 * tracked beneath it. Renders as text, so it is read out by screen readers.
 */
export function LogoWordmark({
  layout = "inline",
  tone = "light",
  size = "md",
  withMark = true,
  className,
}: LogoWordmarkProps) {
  const scale = WORDMARK_SIZE[size];
  const stacked = layout === "stacked";
  return (
    <span
      className={cn(
        "inline-flex shrink-0",
        stacked ? "flex-col items-center gap-2 text-center" : "items-center gap-2.5",
        className,
      )}
    >
      {withMark && <Logo size={scale.mark} tone={tone} />}
      <span className={cn("flex flex-col", stacked ? "items-center" : "items-start")}>
        <span
          className={cn(
            "font-serif leading-[1.35] font-semibold",
            scale.bn,
            tone === "light" ? "text-maroon-900" : "text-ivory-100",
          )}
        >
          প্রিয় চিঠি
        </span>
        <span
          lang="en"
          className={cn(
            "font-display leading-none font-semibold tracking-[0.32em] uppercase",
            scale.en,
            tone === "light" ? "text-gold-700" : "text-gold-300",
          )}
        >
          Priyo Chithi
        </span>
      </span>
    </span>
  );
}
