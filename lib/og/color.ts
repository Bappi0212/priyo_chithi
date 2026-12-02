import "server-only";

/**
 * Colour helpers for SVG output. Theme tokens may use CSS Color 4 syntax
 * (`rgb(200 162 82 / 0.42)`), which the SVG rasteriser does not understand,
 * so every colour is normalised to `#rrggbb` plus a separate opacity.
 */

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export function parseColor(value: string): Rgba {
  const input = value.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,8})$/.exec(input);
  if (hex) {
    let digits = hex[1];
    if (digits.length === 3 || digits.length === 4) {
      digits = Array.from(digits, (d) => d + d).join("");
    }
    const n = (i: number) => parseInt(digits.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: digits.length === 8 ? n(6) / 255 : 1 };
  }
  const fn = /^rgba?\(([^)]+)\)$/.exec(input);
  if (fn) {
    const parts = fn[1].split(/[\s,/]+/).filter(Boolean);
    const channel = (part: string | undefined) => {
      if (!part) return 0;
      return part.endsWith("%") ? (parseFloat(part) / 100) * 255 : parseFloat(part);
    };
    const alphaPart = parts[3];
    const a = alphaPart === undefined ? 1 : alphaPart.endsWith("%") ? parseFloat(alphaPart) / 100 : parseFloat(alphaPart);
    return { r: channel(parts[0]), g: channel(parts[1]), b: channel(parts[2]), a: Number.isFinite(a) ? a : 1 };
  }
  return { r: 0, g: 0, b: 0, a: 1 };
}

function hexOf({ r, g, b }: Rgba): string {
  const to = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** `#rrggbb` of a colour, ignoring its alpha. */
export function solid(value: string): string {
  return hexOf(parseColor(value));
}

/** Alpha of a colour (1 for opaque hex values). */
export function alphaOf(value: string): number {
  return parseColor(value).a;
}

/** Linear blend of two colours; `t` = 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, t: number): string {
  const x = parseColor(a);
  const y = parseColor(b);
  return hexOf({
    r: x.r + (y.r - x.r) * t,
    g: x.g + (y.g - x.g) * t,
    b: x.b + (y.b - x.b) * t,
    a: 1,
  });
}

/** Relative luminance (WCAG) of a colour. */
export function luminance(value: string): number {
  const { r, g, b } = parseColor(value);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

const fmt = (n: number) => String(Math.round(n * 1000) / 1000);

/** `fill="#…" fill-opacity="…"` for a colour and an extra opacity multiplier. */
export function fillAttr(value: string, opacity = 1): string {
  const alpha = alphaOf(value) * opacity;
  return `fill="${solid(value)}"${alpha < 1 ? ` fill-opacity="${fmt(alpha)}"` : ""}`;
}

/** `stroke="#…" stroke-opacity="…"` for a colour and an extra opacity multiplier. */
export function strokeAttr(value: string, opacity = 1): string {
  const alpha = alphaOf(value) * opacity;
  return `stroke="${solid(value)}"${alpha < 1 ? ` stroke-opacity="${fmt(alpha)}"` : ""}`;
}

/** `<stop>` element for a gradient. */
export function stop(offset: number, value: string, opacity = 1): string {
  const alpha = alphaOf(value) * opacity;
  return `<stop offset="${fmt(offset)}" stop-color="${solid(value)}"${alpha < 1 ? ` stop-opacity="${fmt(alpha)}"` : ""}/>`;
}
