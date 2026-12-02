import type { CSSProperties } from "react";
import {
  THEMES_BY_TYPE,
  type InvitationType,
  type ThemeId,
} from "./types";

/**
 * Invitation theme registry.
 *
 * A theme is a set of CSS custom properties (`--inv-*`) plus a few hints for
 * ornaments, confetti and the browser chrome. Components never hard-code
 * theme colours: they use the Tailwind utilities generated from these tokens
 * in `app/globals.css` (`bg-inv-base`, `text-inv-ink`, `border-inv-line`,
 * `bg-inv-primary`, `text-inv-accent`, …) and read `theme.tone` /
 * `theme.ornament` when they need to pick an ornament variant.
 *
 * Token roles
 * - base / base-2      page background and its gradient partner
 * - surface            cards and letter paper sitting on the base
 * - ink / muted        primary and secondary text on base & surface
 * - primary / -deep    strong brand colour for hero bands and buttons; -deep is
 *                      the one to use for text and text-carrying fills (it
 *                      keeps 4.5:1 on base, base-2 and surface in every theme)
 * - on-primary         text on primary
 * - accent / -soft     metallic or highlight colour. On light themes it is below
 *                      4.5:1 on the base, so use it for ornament, icons, rules and
 *                      large numerals only — never for body text
 * - on-accent          text on an accent-filled button
 * - line               hairline borders and dividers
 * - envelope / -deep   envelope body and its shaded flap
 * - seal / on-seal     wax seal and the glyph pressed into it (keep them high-contrast)
 */

export type ThemeVar =
  | "--inv-base"
  | "--inv-base-2"
  | "--inv-surface"
  | "--inv-ink"
  | "--inv-muted"
  | "--inv-primary"
  | "--inv-primary-deep"
  | "--inv-on-primary"
  | "--inv-accent"
  | "--inv-accent-soft"
  | "--inv-on-accent"
  | "--inv-line"
  | "--inv-envelope"
  | "--inv-envelope-deep"
  | "--inv-seal"
  | "--inv-on-seal";

/** Decorative language a theme uses for corners, dividers and backgrounds. */
export type OrnamentStyle =
  | "alpona" // ivory/gold Bengali alpona line-art
  | "floral" // cream botanical garlands
  | "confetti" // playful paper shapes and balloons
  | "stars" // gold stars and sparkles on a night sky
  | "rose"; // soft rose petals and stationery flourishes

export interface ThemeDefinition {
  id: ThemeId;
  type: InvitationType;
  name_bn: string;
  name_en: string;
  description_bn: string;
  /** Overall luminance of the page base — pick ornament/contrast variants with this. */
  tone: "light" | "dark";
  ornament: OrnamentStyle;
  /** Four representative colours for the admin theme selector. */
  swatches: readonly [string, string, string, string];
  /** canvas-confetti palette. */
  confetti: readonly string[];
  /** `<meta name="theme-color">` while the page is open. */
  chrome: string;
  vars: Record<ThemeVar, string>;
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  /* ------------------------------ Wedding ------------------------------ */
  royal_maroon: {
    id: "royal_maroon",
    type: "wedding",
    name_bn: "রয়্যাল মেরুন",
    name_en: "Royal Maroon",
    description_bn: "গাঢ় মেরুন, শ্যাম্পেন সোনালি আর আইভরি আলপনা",
    tone: "light",
    ornament: "alpona",
    swatches: ["#4A0E1C", "#2D0811", "#E2C275", "#FAF5EB"],
    confetti: ["#E2C275", "#C8A252", "#FAF5EB", "#8B2D45", "#F8EED2"],
    chrome: "#4A0E1C",
    vars: {
      "--inv-base": "#FAF5EB",
      "--inv-base-2": "#F3EAD8",
      "--inv-surface": "#FFFDF8",
      "--inv-ink": "#1F1619",
      "--inv-muted": "#6F5F63",
      "--inv-primary": "#4A0E1C",
      "--inv-primary-deep": "#2D0811",
      "--inv-on-primary": "#FAF5EB",
      "--inv-accent": "#C8A252",
      "--inv-accent-soft": "#E2C275",
      "--inv-on-accent": "#2D0811",
      "--inv-line": "rgb(200 162 82 / 0.42)",
      "--inv-envelope": "#5E1529",
      "--inv-envelope-deep": "#3A0B17",
      "--inv-seal": "#C8A252",
      "--inv-on-seal": "#4A0E1C",
    },
  },
  emerald_ivory: {
    id: "emerald_ivory",
    type: "wedding",
    name_bn: "এমারেল্ড আইভরি",
    name_en: "Emerald Ivory",
    description_bn: "রাজকীয় পান্না সবুজ, সোনালি আর উষ্ণ ক্রিম ফুলেল নকশা",
    tone: "light",
    ornament: "floral",
    swatches: ["#0F4D3A", "#0A3528", "#D9BC72", "#FBF7EC"],
    confetti: ["#D9BC72", "#C8A252", "#FBF7EC", "#2F7D62", "#F4E9C9"],
    chrome: "#0F4D3A",
    vars: {
      "--inv-base": "#FBF7EC",
      "--inv-base-2": "#F1EBD9",
      "--inv-surface": "#FFFEF9",
      "--inv-ink": "#16241E",
      "--inv-muted": "#5C6B63",
      "--inv-primary": "#0F4D3A",
      "--inv-primary-deep": "#0A3528",
      "--inv-on-primary": "#FBF7EC",
      "--inv-accent": "#BF9B4A",
      "--inv-accent-soft": "#D9BC72",
      "--inv-on-accent": "#0A3528",
      "--inv-line": "rgb(191 155 74 / 0.42)",
      "--inv-envelope": "#14593F",
      "--inv-envelope-deep": "#0B3A2B",
      "--inv-seal": "#C8A252",
      "--inv-on-seal": "#0A3528",
    },
  },

  /* -------------------------- Birthday invite -------------------------- */
  pastel_joy: {
    id: "pastel_joy",
    type: "birthday_invite",
    name_bn: "প্যাস্টেল খুশি",
    name_en: "Pastel Joy",
    description_bn: "উষ্ণ, হাসিখুশি প্যাস্টেল রং আর কনফেটির উৎসব",
    tone: "light",
    ornament: "confetti",
    swatches: ["#FF8FA3", "#FFD27A", "#8FD3F4", "#FFF7EE"],
    confetti: ["#FF8FA3", "#FFD27A", "#8FD3F4", "#B8E6C1", "#C9B6F7", "#FFB38A"],
    chrome: "#FFE9E0",
    vars: {
      "--inv-base": "#FFF7EE",
      "--inv-base-2": "#FFE9E0",
      "--inv-surface": "#FFFFFF",
      "--inv-ink": "#3B2A3D",
      "--inv-muted": "#736079",
      "--inv-primary": "#E8587C",
      "--inv-primary-deep": "#B8355A",
      "--inv-on-primary": "#FFFFFF",
      "--inv-accent": "#F2A93B",
      "--inv-accent-soft": "#FFD27A",
      "--inv-on-accent": "#3B2A3D",
      "--inv-line": "rgb(232 88 124 / 0.26)",
      "--inv-envelope": "#FFB3C1",
      "--inv-envelope-deep": "#F58BA3",
      "--inv-seal": "#F2A93B",
      "--inv-on-seal": "#3B2A3D",
    },
  },
  midnight_gold: {
    id: "midnight_gold",
    type: "birthday_invite",
    name_bn: "মিডনাইট গোল্ড",
    name_en: "Midnight Gold",
    description_bn: "গাঢ় নেভি রাতের আকাশে সোনালি আভিজাত্য",
    tone: "dark",
    ornament: "stars",
    swatches: ["#0B1026", "#16204A", "#E2C275", "#F5ECD7"],
    confetti: ["#E2C275", "#C8A252", "#F5ECD7", "#6C7FD8", "#FFFFFF"],
    chrome: "#0B1026",
    vars: {
      "--inv-base": "#0B1026",
      "--inv-base-2": "#141C40",
      "--inv-surface": "#161F45",
      "--inv-ink": "#F5ECD7",
      "--inv-muted": "#A9B1CF",
      "--inv-primary": "#E2C275",
      "--inv-primary-deep": "#C8A252",
      "--inv-on-primary": "#0B1026",
      "--inv-accent": "#E2C275",
      "--inv-accent-soft": "#F2DDA4",
      "--inv-on-accent": "#0B1026",
      "--inv-line": "rgb(226 194 117 / 0.32)",
      "--inv-envelope": "#16204A",
      "--inv-envelope-deep": "#0B1230",
      "--inv-seal": "#E2C275",
      "--inv-on-seal": "#0B1026",
    },
  },

  /* --------------------------- Birthday wish --------------------------- */
  rose_letter: {
    id: "rose_letter",
    type: "birthday_wish",
    name_bn: "রোজ লেটার",
    name_en: "Rose Letter",
    description_bn: "উষ্ণ গোলাপি-ক্রিম কাগজে লেখা রোমান্টিক চিঠি",
    tone: "light",
    ornament: "rose",
    swatches: ["#B4576A", "#E7B7BC", "#C9A27E", "#FBF1EC"],
    confetti: ["#E7A1AC", "#B4576A", "#F6D9C9", "#C9A27E", "#FFFFFF"],
    chrome: "#F6E1DC",
    vars: {
      "--inv-base": "#FBF1EC",
      "--inv-base-2": "#F6E1DC",
      "--inv-surface": "#FFFAF6",
      "--inv-ink": "#3B2529",
      "--inv-muted": "#765A5F",
      "--inv-primary": "#A94E61",
      "--inv-primary-deep": "#8E3B4F",
      "--inv-on-primary": "#FFFAF6",
      "--inv-accent": "#B98A5E",
      "--inv-accent-soft": "#DDB892",
      "--inv-on-accent": "#3B2529",
      "--inv-line": "rgb(180 87 106 / 0.28)",
      "--inv-envelope": "#EBC4C4",
      "--inv-envelope-deep": "#D9A2A8",
      "--inv-seal": "#B4576A",
      "--inv-on-seal": "#FFFAF6",
    },
  },
  starry_night: {
    id: "starry_night",
    type: "birthday_wish",
    name_bn: "স্টারি নাইট",
    name_en: "Starry Night",
    description_bn: "গভীর মখমলি রাত আর সোনালি তারার ঝিলিক",
    tone: "dark",
    ornament: "stars",
    swatches: ["#160B26", "#2A1747", "#E8C97A", "#F4EAFB"],
    confetti: ["#E8C97A", "#F6E3B0", "#B79CF0", "#FFFFFF", "#F2A7C3"],
    chrome: "#160B26",
    vars: {
      "--inv-base": "#160B26",
      "--inv-base-2": "#241240",
      "--inv-surface": "#22133A",
      "--inv-ink": "#F4EAFB",
      "--inv-muted": "#B6A6CC",
      "--inv-primary": "#E8C97A",
      "--inv-primary-deep": "#CDAA55",
      "--inv-on-primary": "#160B26",
      "--inv-accent": "#E8C97A",
      "--inv-accent-soft": "#F6E3B0",
      "--inv-on-accent": "#160B26",
      "--inv-line": "rgb(232 201 122 / 0.3)",
      "--inv-envelope": "#2A1747",
      "--inv-envelope-deep": "#1A0D2E",
      "--inv-seal": "#E8C97A",
      "--inv-on-seal": "#160B26",
    },
  },
};

/** Themes available for an invitation type, in display order. */
export function getThemesForType(type: InvitationType): ThemeDefinition[] {
  return THEMES_BY_TYPE[type].map((id) => THEMES[id]);
}

export function getDefaultThemeId(type: InvitationType): ThemeId {
  return THEMES_BY_TYPE[type][0];
}

export function isThemeForType(theme: string, type: InvitationType): boolean {
  return (THEMES_BY_TYPE[type] as readonly string[]).includes(theme);
}

/**
 * Resolve a theme, tolerating stale data: if `theme` does not belong to
 * `type` (e.g. the type was switched), the type's default theme is returned.
 */
export function resolveTheme(
  theme: string | null | undefined,
  type: InvitationType,
): ThemeDefinition {
  if (theme && isThemeForType(theme, type)) {
    return THEMES[theme as ThemeId];
  }
  return THEMES[getDefaultThemeId(type)];
}

/** Inline style that applies a theme's tokens to an element and its subtree. */
export function themeStyle(theme: ThemeDefinition): CSSProperties {
  return theme.vars as CSSProperties;
}
