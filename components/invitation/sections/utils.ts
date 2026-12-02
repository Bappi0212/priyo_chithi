import type { CSSProperties } from "react";
import { dhakaToEpochMs, parseHm, parseYmd, toBnDigits } from "@/lib/bn";
import { getDisplayName } from "@/lib/invitation";
import type { ThemeDefinition } from "@/lib/themes";
import type { EventItem, PublicInvitation } from "@/lib/types";

/**
 * Pure helpers shared by the invitation section kit. Nothing here reads the
 * clock, so every function is safe while rendering.
 */

/** Length of an event in calendars when only its start time is known. */
export const DEFAULT_EVENT_DURATION_MS = 3 * 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

function pad(n: number, width = 2): string {
  return String(n).padStart(width, "0");
}

/** `20270115T130000Z` for an instant. */
export function formatCalendarUtc(ms: number): string {
  const d = new Date(ms);
  return (
    `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

/** `20270115` for the calendar day of a `YYYY-MM-DD` value, plus `offsetDays`. */
function formatCalendarDay(date: string, offsetDays = 0): string | null {
  const ymd = parseYmd(date);
  if (!ymd) return null;
  const d = new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day) + offsetDays * DAY_MS);
  return `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
}

/**
 * The `dates` value of a Google Calendar template link:
 * - timed event: `START/END` in UTC (the Dhaka wall time converted), lasting three hours;
 * - all-day event (no valid time): `YYYYMMDD/YYYYMMDD` with an exclusive end day.
 * `null` when the event has no valid date.
 */
export function getCalendarDates(event: Pick<EventItem, "date" | "time">): string | null {
  if (!parseYmd(event.date)) return null;
  if (parseHm(event.time)) {
    const start = dhakaToEpochMs(event.date, event.time);
    if (start === null) return null;
    return `${formatCalendarUtc(start)}/${formatCalendarUtc(start + DEFAULT_EVENT_DURATION_MS)}`;
  }
  const start = formatCalendarDay(event.date);
  const end = formatCalendarDay(event.date, 1);
  return start && end ? `${start}/${end}` : null;
}

/** "শুভ বিবাহ — রনি ও সাদিয়া" (falls back to whichever part exists). */
export function getEventCalendarTitle(
  event: Pick<EventItem, "title">,
  invitation: Pick<PublicInvitation, "type" | "title" | "content">,
): string {
  const name = getDisplayName(invitation);
  const title = event.title.trim();
  if (title && name) return `${title} — ${name}`;
  return title || name || "নিমন্ত্রণ";
}

/**
 * `https://calendar.google.com/calendar/render?action=TEMPLATE…` for one event,
 * or `null` when the event has no valid date.
 */
export function getGoogleCalendarUrl(
  event: EventItem,
  invitation: Pick<PublicInvitation, "type" | "title" | "content">,
  pageUrl = "",
): string | null {
  const dates = getCalendarDates(event);
  if (!dates) return null;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: getEventCalendarTitle(event, invitation),
    dates,
    ctz: "Asia/Dhaka",
  });
  const details = [event.note.trim(), pageUrl.trim()].filter(Boolean).join("\n\n");
  if (details) params.set("details", details);
  const location = [event.venue, event.address]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
  if (location) params.set("location", location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** `/api/ics/{slug}/{eventId}`, or `null` when no download can exist. */
export function getIcsUrl(slug: string, event: Pick<EventItem, "id" | "date">): string | null {
  if (!slug.trim() || !event.id || !parseYmd(event.date)) return null;
  return `/api/ics/${encodeURIComponent(slug)}/${encodeURIComponent(event.id)}`;
}

/** Bengali-digit display of a phone number exactly as the admin typed it. */
export function formatPhoneBn(phone: string): string {
  return toBnDigits(phone.trim());
}

/** First grapheme of a name, for portrait placeholders. */
export function getInitial(name: string, fallback = "প্"): string {
  const trimmed = name.trim();
  if (!trimmed) return fallback;
  const segmenter =
    typeof Intl !== "undefined" && "Segmenter" in Intl
      ? new Intl.Segmenter("bn", { granularity: "grapheme" })
      : null;
  if (segmenter) {
    const first = segmenter.segment(trimmed)[Symbol.iterator]().next();
    if (!first.done) return first.value.segment;
  }
  return Array.from(trimmed)[0] ?? fallback;
}

/** `true` when a string has no Bengali letters (Latin eyebrows get small caps styling). */
export function isLatinText(text: string): boolean {
  return !/[ঀ-৿]/.test(text);
}

/** Deterministic tilt for polaroid prints, in degrees. */
export function getPolaroidTilt(index: number): number {
  const tilts = [-2.4, 1.8, -1.2, 2.6, -1.8, 1.1, -2.8, 2.1];
  return tilts[index % tilts.length];
}

/** Aspect ratio of an image from its intrinsic size, with a portrait-friendly fallback. */
export function getAspectRatio(
  image: { width: number | null; height: number | null },
  fallback = 4 / 5,
): number {
  if (image.width && image.height && image.width > 0 && image.height > 0) {
    // Clamp extreme panoramas / strips so a gallery stays balanced.
    return Math.min(2.2, Math.max(0.5, image.width / image.height));
  }
  return fallback;
}

/** WCAG relative luminance of a `#rrggbb` colour; `null` for any other notation. */
function relativeLuminance(colour: string): number | null {
  const match = /^#([0-9a-f]{6})$/i.exec(colour.trim());
  if (!match) return null;
  const channels = [0, 2, 4].map((offset) => {
    const value = parseInt(match[1].slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** WCAG contrast ratio of two `#rrggbb` colours; `null` when either cannot be read. */
export function contrastRatio(a: string, b: string): number | null {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const BODY_TEXT_CONTRAST = 4.5;

/**
 * Some bright themes (pastel_joy, rose_letter) use a primary colour that is
 * lovely for bands and ornaments but too light for text-sized UI: primary
 * text on the page grounds, or `on-primary` labels on a primary button.
 * Interactive kit sections apply this style to their root so the kit's
 * `inv` buttons, chips and links draw with `primary-deep` instead. Themes
 * whose primary already reads at 4.5:1 get `undefined` and stay untouched.
 */
export function legiblePrimaryStyle(theme: ThemeDefinition): CSSProperties | undefined {
  const { vars } = theme;
  const primary = vars["--inv-primary"];
  const pairs = [
    contrastRatio(vars["--inv-on-primary"], primary),
    contrastRatio(primary, vars["--inv-surface"]),
    contrastRatio(primary, vars["--inv-base"]),
    contrastRatio(primary, vars["--inv-base-2"]),
  ];
  if (pairs.every((ratio) => ratio === null || ratio >= BODY_TEXT_CONTRAST)) return undefined;
  return { "--inv-primary": "var(--inv-primary-deep)" } as CSSProperties;
}
