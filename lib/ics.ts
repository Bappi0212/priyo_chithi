import { BRAND } from "./constants";
import { dhakaToEpochMs, parseHm, parseYmd } from "./bn";
import { getDisplayName, TYPE_LABELS } from "./invitation";
import { absoluteUrl } from "./site";
import type { EventItem, Invitation } from "./types";

/**
 * iCalendar (RFC 5545) builder for "add to calendar" downloads. Pure: it never
 * reads the clock or the environment beyond `absoluteUrl`.
 */

const CRLF = "\r\n";
const MAX_LINE_OCTETS = 75;
const DEFAULT_DURATION_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

type CalendarInvitation = Pick<
  Invitation,
  "id" | "slug" | "type" | "title" | "content" | "updated_at"
>;

/** Escape a TEXT value: backslash, semicolon, comma and newlines. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

const encoder = new TextEncoder();

/**
 * Fold a content line at 75 octets. Continuation lines start with one space
 * (which counts toward their 75 octets) and never split a UTF-8 character.
 */
export function foldIcsLine(line: string): string {
  if (encoder.encode(line).length <= MAX_LINE_OCTETS) return line;
  const chunks: string[] = [];
  let current = "";
  let currentOctets = 0;
  let limit = MAX_LINE_OCTETS;
  for (const char of line) {
    const octets = encoder.encode(char).length;
    if (currentOctets + octets > limit) {
      chunks.push(current);
      current = "";
      currentOctets = 0;
      limit = MAX_LINE_OCTETS - 1;
    }
    current += char;
    currentOctets += octets;
  }
  if (current) chunks.push(current);
  return chunks.join(`${CRLF} `);
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, "0");
}

/** `20270115T133000Z` */
function formatUtc(ms: number): string {
  const d = new Date(ms);
  return (
    `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

/** `20270115` for a UTC-midnight instant. */
function formatDateOnly(ms: number): string {
  const d = new Date(ms);
  return `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
}

export interface EventIcsOptions {
  /** Link to the invitation page. Defaults to `absoluteUrl("/{slug}")`. */
  pageUrl?: string;
}

/**
 * Builds a one-event calendar for `event`, or `null` when the event has no
 * valid date (there is nothing to put in a calendar).
 *
 * - A date and a time → a timed event (UTC, default length 3 hours).
 * - A date only → an all-day event (`VALUE=DATE`).
 */
export function buildEventIcs(
  invitation: CalendarInvitation,
  event: EventItem,
  options: EventIcsOptions = {},
): string | null {
  const ymd = parseYmd(event.date);
  if (!ymd) return null;

  const pageUrl = options.pageUrl ?? absoluteUrl(`/${invitation.slug}`);
  const hasTime = parseHm(event.time) !== null;

  let dtStart: string;
  let dtEnd: string;
  let anchorMs: number;
  if (hasTime) {
    const start = dhakaToEpochMs(event.date, event.time);
    if (start === null) return null;
    anchorMs = start;
    dtStart = `DTSTART:${formatUtc(start)}`;
    dtEnd = `DTEND:${formatUtc(start + DEFAULT_DURATION_MS)}`;
  } else {
    const dayStart = Date.UTC(ymd.year, ymd.month - 1, ymd.day);
    anchorMs = dayStart;
    dtStart = `DTSTART;VALUE=DATE:${formatDateOnly(dayStart)}`;
    dtEnd = `DTEND;VALUE=DATE:${formatDateOnly(dayStart + DAY_MS)}`;
  }

  const stampMs = Date.parse(invitation.updated_at);
  const dtStamp = formatUtc(Number.isNaN(stampMs) ? anchorMs : stampMs);

  const name = getDisplayName(invitation);
  const eventTitle = event.title.trim() || TYPE_LABELS[invitation.type].bn;
  const summary = `${name} — ${eventTitle}`;
  const location = [event.venue, event.address]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");

  const description = [
    event.note.trim(),
    event.dress_code.trim() ? `পোশাক: ${event.dress_code.trim()}` : "",
    `নিমন্ত্রণপত্র: ${pageUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${BRAND.name_en}//${BRAND.domain}//BN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${invitation.id}-${event.id}@${BRAND.domain}`,
    `DTSTAMP:${dtStamp}`,
    dtStart,
    dtEnd,
    `SUMMARY:${escapeIcsText(summary)}`,
    ...(location ? [`LOCATION:${escapeIcsText(location)}`] : []),
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${pageUrl}`,
    "STATUS:CONFIRMED",
    "TRANSP:OPAQUE",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(summary)}`,
    "TRIGGER:-P1D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.map(foldIcsLine).join(CRLF) + CRLF;
}
