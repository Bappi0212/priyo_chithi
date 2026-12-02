/**
 * Bengali text, number, date and time helpers.
 *
 * Pure and deterministic: nothing here reads the current time, so every
 * function is safe during prerendering and inside `"use cache"` scopes.
 * Event dates and times are wall-clock values in Asia/Dhaka (UTC+06:00,
 * no daylight saving).
 */

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

export const DHAKA_OFFSET_MINUTES = 6 * 60;

export const BN_MONTHS = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
] as const;

export const BN_WEEKDAYS = [
  "রবিবার",
  "সোমবার",
  "মঙ্গলবার",
  "বুধবার",
  "বৃহস্পতিবার",
  "শুক্রবার",
  "শনিবার",
] as const;

/** Months of the Bangla calendar (বঙ্গাব্দ), starting from Boishakh. */
export const BANGLA_MONTHS = [
  "বৈশাখ",
  "জ্যৈষ্ঠ",
  "আষাঢ়",
  "শ্রাবণ",
  "ভাদ্র",
  "আশ্বিন",
  "কার্তিক",
  "অগ্রহায়ণ",
  "পৌষ",
  "মাঘ",
  "ফাল্গুন",
  "চৈত্র",
] as const;

/* ------------------------------------------------------------------ *
 * Digits & numbers
 * ------------------------------------------------------------------ */

/** `2026` → `২০২৬`. Non-digit characters pass through untouched. */
export function toBnDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

/** `০১৭…` → `017…` (for phone numbers and numeric inputs typed in Bengali). */
export function toEnDigits(value: string): string {
  return value.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
}

/** `1500` → `১,৫০০`, `150000` → `১,৫০,০০০` (South Asian grouping). */
export function formatBnNumber(value: number): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  const digits = String(Math.abs(rounded));
  if (digits.length <= 3) return sign + toBnDigits(digits);
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return sign + toBnDigits(`${rest},${last3}`);
}

/** `1500` → `৳১,৫০০`. */
export function formatTaka(value: number): string {
  return `৳${formatBnNumber(value)}`;
}

/** `5` → `৫ম`, `2` → `২য়`, `4` → `৪র্থ`, `11` → `১১তম`. */
export function bnOrdinal(n: number): string {
  const value = Math.trunc(n);
  const suffixes: Record<number, string> = {
    1: "ম",
    2: "য়",
    3: "য়",
    4: "র্থ",
    5: "ম",
    6: "ষ্ঠ",
    7: "ম",
    8: "ম",
    9: "ম",
    10: "ম",
  };
  return `${toBnDigits(value)}${suffixes[value] ?? "তম"}`;
}

/* ------------------------------------------------------------------ *
 * Grammar
 * ------------------------------------------------------------------ */

/** Endings that take a plain "র": the kars া ি ী ু ূ ে ো and the vowels আ এ ও. */
const VOWEL_ENDINGS = new Set([
  "া",
  "ি",
  "ী",
  "ু",
  "ূ",
  "ে",
  "ো",
  "আ",
  "এ",
  "ও",
]);

/**
 * Bengali possessive: `সাদিয়া` → `সাদিয়ার`, `আরিয়ান` → `আরিয়ানের`.
 * Anything unusual (Latin names, digits, rare endings) gets the always-correct
 * hyphenated form `-এর`.
 */
export function bnGenitive(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  const last = trimmed[trimmed.length - 1];
  if (VOWEL_ENDINGS.has(last)) return `${trimmed}র`;
  const code = last.charCodeAt(0);
  const isConsonant =
    (code >= 0x0995 && code <= 0x09b9) || // ক–হ
    code === 0x09ce || // ৎ
    (code >= 0x09dc && code <= 0x09df); // ড় ঢ় য়
  // "য়" typed as য + nukta (U+09AF U+09BC) is also a consonant ending.
  if (isConsonant || code === 0x09bc) return `${trimmed}ের`;
  return `${trimmed}-এর`;
}

/* ------------------------------------------------------------------ *
 * Date & time parsing
 * ------------------------------------------------------------------ */

export interface YmdParts {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
}

export interface HmParts {
  hour: number;
  minute: number;
}

/** Parse `YYYY-MM-DD`; returns `null` for empty or impossible dates. */
export function parseYmd(value: string | null | undefined): YmdParts | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/** Parse `HH:mm` (24-hour); returns `null` for empty or invalid times. */
export function parseHm(value: string | null | undefined): HmParts | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

/**
 * Epoch milliseconds of an Asia/Dhaka wall-clock date (+ optional time).
 * A missing/invalid time means the start of that day in Dhaka.
 */
export function dhakaToEpochMs(
  date: string | null | undefined,
  time?: string | null,
): number | null {
  const ymd = parseYmd(date);
  if (!ymd) return null;
  const hm = parseHm(time) ?? { hour: 0, minute: 0 };
  return (
    Date.UTC(ymd.year, ymd.month - 1, ymd.day, hm.hour, hm.minute) -
    DHAKA_OFFSET_MINUTES * 60_000
  );
}

/** Split an instant into Asia/Dhaka calendar parts. */
export function epochMsToDhakaParts(ms: number): YmdParts &
  HmParts & { weekday: number } {
  const shifted = new Date(ms + DHAKA_OFFSET_MINUTES * 60_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    weekday: shifted.getUTCDay(),
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** `YYYY-MM-DD` of an instant, in Asia/Dhaka. */
export function epochMsToDhakaYmd(ms: number): string {
  const p = epochMsToDhakaParts(ms);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

/* ------------------------------------------------------------------ *
 * Date & time formatting
 * ------------------------------------------------------------------ */

/** `2026-12-18` → `১৮ ডিসেম্বর ২০২৬`. Returns `""` for an empty/invalid date. */
export function formatBnDate(date: string | null | undefined): string {
  const ymd = parseYmd(date);
  if (!ymd) return "";
  return `${toBnDigits(ymd.day)} ${BN_MONTHS[ymd.month - 1]} ${toBnDigits(ymd.year)}`;
}

/** `2026-12-18` → `শুক্রবার`. */
export function formatBnWeekday(date: string | null | undefined): string {
  const ymd = parseYmd(date);
  if (!ymd) return "";
  const weekday = new Date(
    Date.UTC(ymd.year, ymd.month - 1, ymd.day),
  ).getUTCDay();
  return BN_WEEKDAYS[weekday];
}

/** `2026-12-18` → `শুক্রবার, ১৮ ডিসেম্বর ২০২৬`. */
export function formatBnDateLong(date: string | null | undefined): string {
  const formatted = formatBnDate(date);
  if (!formatted) return "";
  return `${formatBnWeekday(date)}, ${formatted}`;
}

/** Part of the day as spoken in Bengali for a 24-hour clock hour. */
export function bnDayPeriod(hour: number): string {
  if (hour >= 4 && hour < 6) return "ভোর";
  if (hour >= 6 && hour < 12) return "সকাল";
  if (hour >= 12 && hour < 15) return "দুপুর";
  if (hour >= 15 && hour < 18) return "বিকাল";
  if (hour >= 18 && hour < 20) return "সন্ধ্যা";
  return "রাত";
}

/** `19:30` → `সন্ধ্যা ৭:৩০`, `20:00` → `রাত ৮টা`. Returns `""` when invalid. */
export function formatBnTime(time: string | null | undefined): string {
  const hm = parseHm(time);
  if (!hm) return "";
  const hour12 = hm.hour % 12 === 0 ? 12 : hm.hour % 12;
  const period = bnDayPeriod(hm.hour);
  if (hm.minute === 0) return `${period} ${toBnDigits(hour12)}টা`;
  return `${period} ${toBnDigits(hour12)}:${toBnDigits(pad2(hm.minute))}`;
}

/** An ISO instant as a Bengali date in Dhaka: `১২ ডিসেম্বর ২০২৬`. */
export function formatBnDateFromIso(iso: string | null | undefined): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  return formatBnDate(epochMsToDhakaYmd(ms));
}

/** An ISO instant as Bengali date + time in Dhaka: `১২ ডিসেম্বর ২০২৬, রাত ৮:১৫`. */
export function formatBnDateTimeFromIso(
  iso: string | null | undefined,
): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const p = epochMsToDhakaParts(ms);
  const date = formatBnDate(`${p.year}-${pad2(p.month)}-${pad2(p.day)}`);
  return `${date}, ${formatBnTime(`${pad2(p.hour)}:${pad2(p.minute)}`)}`;
}

/**
 * Relative time between two instants (pass the current time explicitly):
 * `এইমাত্র`, `৫ মিনিট আগে`, `২ ঘণ্টা আগে`, `৩ দিন আগে`, then the full date.
 */
export function formatBnRelative(iso: string, nowMs: number): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";
  const diff = Math.max(0, nowMs - then);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return "এইমাত্র";
  if (diff < hour) return `${toBnDigits(Math.floor(diff / minute))} মিনিট আগে`;
  if (diff < day) return `${toBnDigits(Math.floor(diff / hour))} ঘণ্টা আগে`;
  if (diff < 7 * day) return `${toBnDigits(Math.floor(diff / day))} দিন আগে`;
  return formatBnDateFromIso(iso);
}

/* ------------------------------------------------------------------ *
 * Countdown
 * ------------------------------------------------------------------ */

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** `true` once the target moment has passed. */
  done: boolean;
}

/** Break the time remaining until `targetMs` into দিন / ঘণ্টা / মিনিট / সেকেন্ড. */
export function getCountdownParts(
  targetMs: number,
  nowMs: number,
): CountdownParts {
  const remaining = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(remaining / 1000);
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    done: remaining === 0,
  };
}

/* ------------------------------------------------------------------ *
 * Bangla calendar (বঙ্গাব্দ) — Bangladesh's revised national calendar (2019)
 * ------------------------------------------------------------------ */

export interface BanglaCalendarDate {
  /** Bangla year, e.g. 1433. */
  year: number;
  /** 0 = বৈশাখ … 11 = চৈত্র */
  monthIndex: number;
  monthName: string;
  day: number;
}

function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Convert a Gregorian `YYYY-MM-DD` to the Bangladeshi Bangla calendar.
 *
 * The year starts on 14 April. Boishakh–Ashwin have 31 days, Kartik–Magh and
 * Chaitra 30, and Falgun 29 (30 when its February falls in a Gregorian leap
 * year). Fixed points: 21 February = ৮ ফাল্গুন, 26 March = ১২ চৈত্র,
 * 16 December = ১ পৌষ.
 */
export function toBanglaCalendar(
  date: string | null | undefined,
): BanglaCalendarDate | null {
  const ymd = parseYmd(date);
  if (!ymd) return null;

  const onOrAfterNewYear =
    ymd.month > 4 || (ymd.month === 4 && ymd.day >= 14);
  const startYear = onOrAfterNewYear ? ymd.year : ymd.year - 1;
  // Falgun of this Bangla year contains the February of `startYear + 1`.
  const falgunDays = isGregorianLeapYear(startYear + 1) ? 30 : 29;
  const monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunDays, 30];

  let dayOfYear = Math.round(
    (Date.UTC(ymd.year, ymd.month - 1, ymd.day) - Date.UTC(startYear, 3, 14)) /
      86_400_000,
  );
  let monthIndex = 0;
  while (monthIndex < 11 && dayOfYear >= monthLengths[monthIndex]) {
    dayOfYear -= monthLengths[monthIndex];
    monthIndex += 1;
  }

  return {
    year: startYear - 593,
    monthIndex,
    monthName: BANGLA_MONTHS[monthIndex],
    day: dayOfYear + 1,
  };
}

/** `2026-12-18` → `৩ পৌষ ১৪৩৩ বঙ্গাব্দ`. Returns `""` when invalid. */
export function formatBanglaCalendarDate(
  date: string | null | undefined,
): string {
  const bangla = toBanglaCalendar(date);
  if (!bangla) return "";
  return `${toBnDigits(bangla.day)} ${bangla.monthName} ${toBnDigits(bangla.year)} বঙ্গাব্দ`;
}
