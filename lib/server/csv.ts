import { epochMsToDhakaParts } from "../bn";
import type { Attendance, GuestWish } from "../types";

/**
 * CSV export of guest wishes / RSVPs.
 *
 * UTF-8 with a BOM so Excel shows Bengali correctly, CRLF line endings, every
 * cell quoted, and spreadsheet formulas neutralised (CSV injection).
 */

const BOM = "﻿";

export const CSV_HEADER = ["নাম", "উপস্থিতি", "অতিথি সংখ্যা", "শুভেচ্ছা বার্তা", "সময়"] as const;

const ATTENDANCE_LABELS: Record<Attendance, string> = {
  yes: "আসবেন",
  no: "আসতে পারবেন না",
  unspecified: "জানাননি",
};

/** Cells that a spreadsheet would read as a formula get a leading apostrophe. */
export function neutralizeCsvCell(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function quote(value: string): string {
  return `"${neutralizeCsvCell(value).replace(/"/g, '""')}"`;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** `2027-01-14 19:05` in Asia/Dhaka, or `""` for an unparsable timestamp. */
export function formatDhakaTimestamp(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const p = epochMsToDhakaParts(ms);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)} ${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function buildWishesCsv(wishes: readonly GuestWish[]): string {
  const rows: string[][] = [
    [...CSV_HEADER],
    ...wishes.map((wish) => [
      wish.name,
      ATTENDANCE_LABELS[wish.attending],
      wish.attending === "yes" ? String(wish.guest_count) : "",
      wish.message,
      formatDhakaTimestamp(wish.created_at),
    ]),
  ];
  return BOM + rows.map((row) => row.map(quote).join(",")).join("\r\n") + "\r\n";
}
