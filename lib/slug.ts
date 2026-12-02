import { toBnDigits } from "./bn";
import {
  RESERVED_SLUGS,
  SLUG_MAX_LENGTH,
  SLUG_MIN_LENGTH,
} from "./constants";

/**
 * URL slug helpers for `priyochithi.com/{slug}`.
 * A valid slug is lowercase a–z / 0–9 words joined by single hyphens.
 */

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/* ------------------------------------------------------------------ *
 * Bengali → Latin transliteration (for auto-suggested slugs)
 * ------------------------------------------------------------------ */

const CONSONANTS: Record<string, string> = {
  ক: "k",
  খ: "kh",
  গ: "g",
  ঘ: "gh",
  ঙ: "ng",
  চ: "ch",
  ছ: "chh",
  জ: "j",
  ঝ: "jh",
  ঞ: "n",
  ট: "t",
  ঠ: "th",
  ড: "d",
  ঢ: "dh",
  ণ: "n",
  ত: "t",
  থ: "th",
  দ: "d",
  ধ: "dh",
  ন: "n",
  প: "p",
  ফ: "f",
  ব: "b",
  ভ: "bh",
  ম: "m",
  য: "j",
  র: "r",
  ল: "l",
  শ: "sh",
  ষ: "sh",
  স: "s",
  হ: "h",
  ৎ: "t",
};

const INDEPENDENT_VOWELS: Record<string, string> = {
  অ: "o",
  আ: "a",
  ই: "i",
  ঈ: "i",
  উ: "u",
  ঊ: "u",
  ঋ: "ri",
  এ: "e",
  ঐ: "oi",
  ও: "o",
  ঔ: "ou",
};

/** Dependent vowel signs (কার), keyed by code point to avoid combining-mark typos. */
const VOWEL_SIGNS: Record<string, string> = {
  "া": "a", // া
  "ি": "i", // ি
  "ী": "i", // ী
  "ু": "u", // ু
  "ূ": "u", // ূ
  "ৃ": "ri", // ৃ
  "ে": "e", // ে
  "ৈ": "oi", // ৈ
  "ো": "o", // ো
  "ৌ": "ou", // ৌ
};

const SIGNS: Record<string, string> = {
  "ং": "ng", // ং
  "ঃ": "h", // ঃ
  "ঁ": "n", // ঁ
};

const HASANTA = "্"; // ্
const NUKTA = "়"; // ়

/** Consonants that change sound with a nukta: য় · ড় · ঢ়. */
const NUKTA_FORMS: Record<string, string> = {
  "য": "y",
  "ড": "r",
  "ঢ": "rh",
};

/**
 * Rough phonetic transliteration, good enough for readable slugs:
 * `রনি ও সাদিয়া` → `roni o sadiya`, `আরিয়ান` → `ariyan`,
 * `জন্মদিন` → `jonmodin`. The admin can always edit the suggestion.
 */
export function transliterateBn(input: string): string {
  // After NFC, য়/ড়/ঢ় are always "base consonant + nukta" (they are
  // composition exclusions), so one code path handles both typed forms.
  const chars = Array.from(input.normalize("NFC"));
  let out = "";

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];

    if (ch in CONSONANTS) {
      let latin = CONSONANTS[ch];
      let j = i + 1;
      if (chars[j] === NUKTA) {
        latin = NUKTA_FORMS[ch] ?? latin;
        j += 1;
      }
      out += latin;

      const next = chars[j];
      if (next === HASANTA) {
        i = j; // conjunct: no inherent vowel
        continue;
      }
      // Inherent "o" only when another consonant/sign of the same word follows.
      if (next !== undefined && (next in CONSONANTS || next in SIGNS)) {
        out += "o";
      }
      i = j - 1;
      continue;
    }
    if (ch in VOWEL_SIGNS) {
      out += VOWEL_SIGNS[ch];
      continue;
    }
    if (ch in INDEPENDENT_VOWELS) {
      out += INDEPENDENT_VOWELS[ch];
      continue;
    }
    if (ch in SIGNS) {
      out += SIGNS[ch];
      continue;
    }
    if (ch === HASANTA || ch === NUKTA) continue;
    if (ch >= "০" && ch <= "৯") {
      out += String(ch.charCodeAt(0) - 0x09e6); // Bengali digits ০–৯
      continue;
    }
    out += ch;
  }

  return out;
}

/* ------------------------------------------------------------------ *
 * Slug creation & validation
 * ------------------------------------------------------------------ */

/**
 * Turn any text (English or Bengali) into a clean slug:
 * `Rony & Sadia` → `rony-sadia`, `আরিয়ান ৫` → `ariyan-5`.
 */
export function slugify(input: string): string {
  return transliterateBn(input)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip Latin diacritics
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/g, "");
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.includes(slug.toLowerCase());
}

export type SlugProblem =
  | "empty"
  | "too_short"
  | "too_long"
  | "invalid_chars"
  | "reserved";

/** Returns `null` when the slug is well-formed and not reserved. */
export function getSlugProblem(slug: string): SlugProblem | null {
  if (!slug) return "empty";
  if (slug.length < SLUG_MIN_LENGTH) return "too_short";
  if (slug.length > SLUG_MAX_LENGTH) return "too_long";
  if (!SLUG_PATTERN.test(slug)) return "invalid_chars";
  if (isReservedSlug(slug)) return "reserved";
  return null;
}

export function isValidSlug(slug: string): boolean {
  return getSlugProblem(slug) === null;
}

/** Admin-facing explanation of a slug problem. */
export const SLUG_PROBLEM_MESSAGES: Record<SlugProblem, string> = {
  empty: "একটি লিংক (slug) দিন",
  too_short: `লিংকটি কমপক্ষে ${toBnDigits(SLUG_MIN_LENGTH)} অক্ষরের হতে হবে`,
  too_long: `লিংকটি সর্বোচ্চ ${toBnDigits(SLUG_MAX_LENGTH)} অক্ষরের হতে পারে`,
  invalid_chars: "শুধু ছোট হাতের ইংরেজি অক্ষর, সংখ্যা ও হাইফেন (-) ব্যবহার করুন",
  reserved: "এই নামটি সিস্টেমের জন্য সংরক্ষিত — অন্য একটি বেছে নিন",
};
