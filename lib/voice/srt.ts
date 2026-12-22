/**
 * Tolerant SubRip (`.srt`) parser — also reads simple WebVTT.
 *
 * Pure and dependency-free: safe during server rendering, hydration and in
 * the admin studio. It never throws; anything it cannot read is skipped, and
 * garbage yields `[]`.
 */

import type { SrtCue } from "./types";

/**
 * `[HH:]MM:SS[,.]m{1,3}` on both sides of `-->`, optionally followed by cue
 * settings (`align:start position:10%` …), which are ignored.
 */
const TIME_LINE =
  /^\s*((?:\d+:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,3})?)\s*-->\s*((?:\d+:)?\d{1,2}:\d{1,2}(?:[.,]\d{1,3})?)(?:\s.*)?$/;

/** Markup tags (`<i>`, `</b>`, `<font color="…">`, `<c.yellow>`, `<00:01.000>`). */
const TAG = /<\/?(?:[A-Za-z]|\d)[^<>]*>/g;
/** SSA/ASS override blocks such as `{\an8}` or `{\i1}`. */
const ASS_OVERRIDE = /\{\\[^{}]*\}/g;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  lrm: "",
  rlm: "",
};

/** Seconds from `HH:MM:SS,mmm` / `MM:SS.m` …; `NaN` when unreadable. */
function parseTimestamp(value: string): number {
  const [clock, fraction = ""] = value.split(/[.,]/);
  const parts = clock.split(":").map(Number);
  if (parts.some((part) => !Number.isFinite(part))) return Number.NaN;
  const [hours, minutes, seconds] = parts.length === 3 ? parts : [0, ...parts];
  if (minutes >= 60 || seconds >= 60) return Number.NaN;
  // The fraction is a decimal fraction of a second: ",5" is 500 ms.
  const millis = fraction ? Number(fraction.padEnd(3, "0")) : 0;
  return hours * 3600 + minutes * 60 + seconds + millis / 1000;
}

/** Cue text → plain text on one line. */
function cleanText(lines: string[]): string {
  return lines
    .join(" ")
    .replace(TAG, "")
    .replace(ASS_OVERRIDE, "")
    .replace(/&(amp|lt|gt|quot|apos|nbsp|lrm|rlm);/g, (_, name: string) => ENTITIES[name])
    .replace(/[\u200E\u200F\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface DraftCue {
  index: number | null;
  start: number;
  end: number;
  lines: string[];
  position: number;
}

/**
 * Parse SubRip (or simple WebVTT) text into cues sorted by start time.
 *
 * Accepts a UTF-8 BOM, CRLF/CR line ends, optional cue numbers, `,` or `.`
 * before 1–3 millisecond digits, a missing hours field, cue settings after
 * the end time, a `WEBVTT` header and `NOTE`/`STYLE`/`REGION` blocks. Tags
 * are stripped, line breaks folded into single spaces, empty cues skipped.
 * An end before its start is clamped to the start.
 */
export function parseSrt(source: string | null | undefined): SrtCue[] {
  if (typeof source !== "string" || !source) return [];

  const lines = source.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  const drafts: DraftCue[] = [];
  let current: DraftCue | null = null;
  /** Lines seen since the last blank line while outside a cue. */
  let pending: string[] = [];
  let position = 0;

  for (const line of lines) {
    const time = TIME_LINE.exec(line);
    if (time) {
      let index: number | null = null;
      if (current) {
        // A cue number written without a blank line before it ends up as the
        // previous cue's last text line.
        const last: string | undefined = current.lines[current.lines.length - 1];
        if (last !== undefined && /^\s*\d+\s*$/.test(last)) {
          current.lines.pop();
          index = Number(last);
        }
      } else {
        const last: string | undefined = pending[pending.length - 1];
        if (last !== undefined && /^\s*\d+\s*$/.test(last)) index = Number(last);
      }
      pending = [];
      const start = parseTimestamp(time[1]);
      const end = parseTimestamp(time[2]);
      position += 1;
      if (Number.isFinite(start) && Number.isFinite(end)) {
        current = { index, start, end: Math.max(start, end), lines: [], position };
        drafts.push(current);
      } else {
        current = null;
      }
      continue;
    }

    if (!line.trim()) {
      current = null;
      pending = [];
      continue;
    }

    if (current) current.lines.push(line);
    else pending.push(line); // WEBVTT header, NOTE/STYLE blocks, cue numbers, ids
  }

  const cues: SrtCue[] = [];
  for (const draft of drafts) {
    const text = cleanText(draft.lines);
    if (!text) continue;
    cues.push({
      index: draft.index ?? draft.position,
      start: draft.start,
      end: draft.end,
      text,
    });
  }
  // Array.prototype.sort is stable: cues with equal starts keep file order.
  return cues.sort((a, b) => a.start - b.start);
}
