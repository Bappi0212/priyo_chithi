import { toEnDigits } from "./bn";
import type { EventItem } from "./types";

/** Join class names, skipping falsy values. */
export function cn(
  ...inputs: Array<string | number | false | null | undefined>
): string {
  let out = "";
  for (const input of inputs) {
    if (!input && input !== 0) continue;
    out += out ? ` ${input}` : String(input);
  }
  return out;
}

/** Clamp a number into `[min, max]`. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const PATH_BASE = "https://site.invalid";

/**
 * `true` when a value starting with "/" really is a path on this site.
 * Browsers read `/\evil.example/x` or `/<tab>/evil.example` as
 * `//evil.example/x`, so a path must not contain backslashes, whitespace or
 * control characters and must resolve to the page's own origin.
 */
function isSitePath(path: string): boolean {
  if (path.startsWith("//")) return false;
  if (/[\s\\\u0000-\u001f\u007f-\u009f]/.test(path)) return false;
  try {
    return new URL(path, PATH_BASE).origin === PATH_BASE;
  } catch {
    return false;
  }
}

/**
 * Return `url` only when it is a safe link target: an absolute http(s) URL or
 * a site-relative path. Anything else (javascript:, data:, protocol-relative
 * tricks, garbage) → `null`.
 * Always pass admin-entered URLs through this before using them in `href`/`src`.
 */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return isSitePath(trimmed) ? trimmed : null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    // not a URL
  }
  return null;
}

/** `true` for images that must bypass the Next.js optimizer (SVG, blob:, data:). */
export function isUnoptimizedImageSrc(src: string): boolean {
  return (
    src.startsWith("blob:") ||
    src.startsWith("data:") ||
    /\.svg(?:$|[?#])/i.test(src)
  );
}

/**
 * Digits-only international form of a Bangladeshi phone number:
 * `01712-345678` / `+880 1712 345678` / `০১৭১২৩৪৫৬৭৮` → `8801712345678`.
 * Numbers that already carry another country code are kept as typed (digits only).
 */
export function normalizePhone(input: string | null | undefined): string {
  if (!input) return "";
  const digits = toEnDigits(input).replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0") && digits.length === 11) return `88${digits}`;
  if (digits.startsWith("1") && digits.length === 10) return `880${digits}`;
  return digits;
}

/** `8801712345678` → `+880 1712-345678` for display. */
export function formatPhoneDisplay(input: string | null | undefined): string {
  const digits = normalizePhone(input);
  if (digits.startsWith("880") && digits.length === 13) {
    return `+880 ${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  return digits ? `+${digits}` : "";
}

/** `tel:` link for a phone number, or `null` when empty. */
export function telLink(input: string | null | undefined): string | null {
  const digits = normalizePhone(input);
  return digits ? `tel:+${digits}` : null;
}

/** Google Maps link for an event: the admin's link when valid, else a search for the venue. */
export function getMapsUrl(
  event: Pick<EventItem, "maps_url" | "venue" | "address">,
): string | null {
  const custom = safeHttpUrl(event.maps_url);
  if (custom && !custom.startsWith("/")) return custom;
  const query = [event.venue, event.address]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Split multi-paragraph text (blank-line separated) into trimmed paragraphs. */
export function splitParagraphs(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/**
 * Collision-resistant id for list items created in the browser or on the
 * server. Call it from event handlers / request handlers only — never while
 * rendering (random values are not allowed during prerendering).
 */
export function createId(prefix = ""): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : Math.random().toString(36).slice(2, 12) +
        Math.random().toString(36).slice(2, 8);
  return prefix ? `${prefix}_${random}` : random;
}

/**
 * Tiny deterministic PRNG (mulberry32). Use it for decorative "random"
 * layouts (sparkles, confetti dots) so server and client render identically.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
