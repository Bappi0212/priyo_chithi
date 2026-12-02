/**
 * Colour context shared by every colour-bearing primitive.
 *
 * - `"brand"` (default) — the Priyo Chithi palette: maroon, gold and ivory.
 *   Used by the admin panel and the landing page.
 * - `"inv"` — the `inv-*` invitation tokens that `themeStyle(theme)` sets on a
 *   page root, so guest-facing forms re-skin with the invitation theme
 *   (light or dark) without any extra work.
 *
 * Class names are written out in full so Tailwind can see them.
 */
export type Tone = "brand" | "inv";

type ToneClasses = Record<Tone, string>;

/**
 * Status colours for the `inv` tone are mixed with the theme's ink colour, so
 * the same class is a deep red on light themes and a soft coral on dark ones.
 */
export const toneText = {
  /** Primary reading colour. */
  strong: { brand: "text-ink-900", inv: "text-inv-ink" },
  /** Labels and secondary headings. */
  label: { brand: "text-ink-700", inv: "text-inv-ink" },
  /** Hints, captions and helper copy (still ≥ 4.5:1). */
  muted: { brand: "text-ink-500", inv: "text-inv-muted" },
  /** Display headings. */
  heading: { brand: "text-maroon-900", inv: "text-inv-ink" },
  /** Small accents: icons, numerals, links. */
  accent: { brand: "text-gold-600", inv: "text-inv-accent" },
  danger: {
    brand: "text-red-700",
    inv: "text-[color:color-mix(in_oklab,#dc2626_58%,var(--inv-ink))]",
  },
  success: {
    brand: "text-emerald-700",
    inv: "text-[color:color-mix(in_oklab,#059669_58%,var(--inv-ink))]",
  },
  warning: {
    brand: "text-amber-700",
    inv: "text-[color:color-mix(in_oklab,#d97706_58%,var(--inv-ink))]",
  },
} as const satisfies Record<string, ToneClasses>;

/** The keyboard focus outline. Brand uses the global gold `:focus-visible` rule. */
export const toneFocus: ToneClasses = {
  brand: "",
  inv: "focus-visible:outline-inv-accent",
};

/** Frame of a text-entry control (the element that owns the border). */
export const controlFrame: ToneClasses = {
  brand:
    "border-ivory-400 bg-ivory-50 text-ink-900 not-focus-within:hover:border-gold-500 focus-within:border-gold-600 focus-within:ring-gold-300/40",
  inv: "border-inv-line bg-inv-surface text-inv-ink not-focus-within:hover:border-inv-accent/80 focus-within:border-inv-accent focus-within:ring-inv-accent/25",
};

/** Replaces `controlFrame` while the control is invalid. */
export const controlFrameInvalid: ToneClasses = {
  brand:
    "border-red-600 bg-ivory-50 text-ink-900 focus-within:border-red-600 focus-within:ring-red-500/20",
  inv: "border-[color:color-mix(in_oklab,#dc2626_70%,var(--inv-ink))] bg-inv-surface text-inv-ink focus-within:ring-[color:color-mix(in_oklab,#dc2626_22%,transparent)]",
};

/** Placeholder colour, plus an autofill reset so browsers do not repaint the field. */
export const controlPlaceholder: ToneClasses = {
  brand:
    "placeholder:text-ink-400 autofill:shadow-[inset_0_0_0_1000px_var(--color-ivory-50)] autofill:[-webkit-text-fill-color:var(--color-ink-900)]",
  inv: "placeholder:text-inv-muted/75 autofill:shadow-[inset_0_0_0_1000px_var(--inv-surface)] autofill:[-webkit-text-fill-color:var(--inv-ink)]",
};

/** Shared geometry of text-entry frames. */
export const CONTROL_FRAME_BASE =
  "rounded-xl border shadow-[inset_0_1px_2px_rgb(45_8_17/0.04)] transition-[border-color,box-shadow] duration-200 ease-luxe focus-within:ring-4";

/** Hairline borders and dividers. */
export const toneLine: ToneClasses = {
  brand: "border-gold-500/30",
  inv: "border-inv-line",
};

/** Raised surface (cards, dialogs, menus). */
export const toneSurface: ToneClasses = {
  brand: "bg-ivory-50 text-ink-900",
  inv: "bg-inv-surface text-inv-ink",
};
