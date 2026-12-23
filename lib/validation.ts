import { z } from "zod";
import { dhakaToEpochMs, parseHm, parseYmd, toBnDigits, toEnDigits } from "./bn";
import { LIMITS } from "./constants";
import { cleanDomain } from "./site";
import { getSlugProblem, isValidSlug, SLUG_PROBLEM_MESSAGES } from "./slug";
import { isThemeForType } from "./themes";
import { parseSrt } from "./voice";
import {
  ATTENDANCE_VALUES,
  HIGHLIGHT_ICONS,
  INVITATION_TYPES,
  THEME_IDS,
  TRADITIONS,
  type GuestWishInput,
  type InvitationInput,
  type InvitationPatch,
  type PackageId,
  type SiteSettingsPatch,
} from "./types";
import { normalizePhone, safeHttpUrl } from "./utils";

/**
 * Validation schemas shared by the server (route handlers) and the client
 * (admin studio, guest wish form). Client-safe: no server-only imports.
 *
 * Messages are English where only the admin reads them and short, kind
 * Bengali where a guest does. Slug messages reuse the admin-facing Bengali
 * copy from `lib/slug`.
 */

/* ------------------------------------------------------------------ *
 * Text hygiene
 * ------------------------------------------------------------------ */

/**
 * Code points that never belong in stored text: C0/C1 control characters,
 * the bidirectional override/isolate marks that can visually scramble a page,
 * and lone UTF-16 surrogates (Postgres text/jsonb rejects them; valid pairs
 * such as emoji arrive here already combined, because iteration is by code point).
 * ZWJ (U+200D) and ZWNJ (U+200C) are deliberately kept — Bengali needs them
 * to shape conjuncts such as "র‍্য".
 */
function isUnsafeCodePoint(code: number): boolean {
  return (
    code <= 0x1f ||
    (code >= 0x7f && code <= 0x9f) ||
    code === 0x200e ||
    code === 0x200f ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2066 && code <= 0x2069) ||
    (code >= 0xd800 && code <= 0xdfff) ||
    code === 0xfeff
  );
}

function sanitize(value: string, keepLineBreaks: boolean): string {
  let out = "";
  for (const char of value.replace(/\r\n?/g, "\n")) {
    const code = char.codePointAt(0) ?? 0;
    if (code === 0x0a || code === 0x2028 || code === 0x2029) {
      out += keepLineBreaks ? "\n" : " ";
    } else if (code === 0x09) {
      out += " ";
    } else if (!isUnsafeCodePoint(code)) {
      out += char;
    }
  }
  return out;
}

/** One line of text: unsafe characters removed, line breaks folded into spaces, ends trimmed. */
export function cleanLine(value: string): string {
  return sanitize(value, false).trim();
}

/** Multi-line text: unsafe characters removed, line endings normalised to `\n`, ends trimmed. */
export function cleanText(value: string): string {
  return sanitize(value, true).trim();
}

/** Guest-entered single line (a name): NFC, unsafe characters removed, whitespace collapsed. */
export function cleanGuestLine(value: string): string {
  return sanitize(value.normalize("NFC"), false).replace(/\s+/g, " ").trim();
}

/**
 * Guest-entered message: NFC, unsafe characters removed, runs of spaces
 * collapsed, at most one blank line between paragraphs.
 */
export function cleanGuestText(value: string): string {
  return sanitize(value.normalize("NFC"), true)
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Accepts numbers typed as text, including Bengali digits ("৩" → 3). */
function numericInput(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const text = toEnDigits(value).trim();
  if (text === "" || !/^-?\d+(?:\.\d+)?$/.test(text)) return value;
  return Number(text);
}

/* ------------------------------------------------------------------ *
 * Field builders (admin-facing, English messages)
 * ------------------------------------------------------------------ */

const line = (label: string, max: number) =>
  z
    .string({ error: `${label} must be text` })
    .overwrite(cleanLine)
    .max(max, `${label} can be at most ${max} characters`);

const text = (label: string, max: number) =>
  z
    .string({ error: `${label} must be text` })
    .overwrite(cleanText)
    .max(max, `${label} can be at most ${max} characters`);

const flag = (label: string) =>
  z.boolean({ error: `${label} must be switched on or off` });

const URL_RULE = 'must be an http(s) link or a path starting with "/"';

/**
 * A link `safeHttpUrl` accepts: an http(s) URL, or a site-relative path that
 * really stays on this site (no `/\evil.example` style protocol-relative tricks).
 */
export function isSafeLinkValue(value: string): boolean {
  return safeHttpUrl(value) !== null;
}

/** Empty, or a link that {@link isSafeLinkValue} accepts. */
const optionalUrl = (label: string) =>
  z
    .string({ error: `${label} must be text` })
    .overwrite(cleanLine)
    .max(LIMITS.url, `${label} can be at most ${LIMITS.url} characters`)
    .refine(
      (value) => value === "" || isSafeLinkValue(value),
      `${label} ${URL_RULE}`,
    );

const idSchema = z
  .string({ error: "Every list item needs an id" })
  .regex(/^[A-Za-z0-9_-]{1,64}$/, "Invalid item id");

const dateSchema = (label: string) =>
  z
    .string({ error: `${label} must be text` })
    .refine(
      (value) =>
        value === "" ||
        (/^\d{4}-\d{2}-\d{2}$/.test(value) && parseYmd(value) !== null),
      `${label} must be a real date in the format YYYY-MM-DD`,
    );

const timeSchema = (label: string) =>
  z
    .string({ error: `${label} must be text` })
    .refine(
      (value) =>
        value === "" || (/^\d{2}:\d{2}$/.test(value) && parseHm(value) !== null),
      `${label} must be a 24-hour time in the format HH:mm`,
    );

const pixelSize = z
  .number({ error: "Image size must be a number or null" })
  .int("Image size must be a whole number")
  .min(1, "Image size must be at least 1px")
  .max(50_000, "Image size is too large")
  .nullable();

const imageSchema = z.object(
  {
    url: z
      .string({ error: "Image link must be text" })
      .overwrite(cleanLine)
      .min(1, "Image link is missing — upload the photo again")
      .max(LIMITS.url, `Image link can be at most ${LIMITS.url} characters`)
      .refine(
        (value) => value === "" || isSafeLinkValue(value),
        `Image link ${URL_RULE} — wait for the upload to finish`,
      ),
    width: pixelSize,
    height: pixelSize,
    caption: line("Caption", LIMITS.caption),
  },
  { error: "Image must be an object with a link" },
);

/** Reports the second and later occurrences of an id inside a list. */
function findDuplicateIds(items: ReadonlyArray<{ id: string }>): number[] {
  const seen = new Set<string>();
  const duplicates: number[] = [];
  items.forEach((item, index) => {
    if (seen.has(item.id)) duplicates.push(index);
    seen.add(item.id);
  });
  return duplicates;
}

/* ------------------------------------------------------------------ *
 * Invitation content
 * ------------------------------------------------------------------ */

const eventSchema = z.object(
  {
    id: idSchema,
    title: line("Event title", LIMITS.title),
    date: dateSchema("Event date"),
    time: timeSchema("Event time"),
    venue: line("Venue", LIMITS.shortText),
    address: text("Address", LIMITS.address),
    maps_url: optionalUrl("Map link"),
    dress_code: line("Dress code", LIMITS.shortText),
    note: text("Event note", LIMITS.address),
    is_main: flag("Main event"),
  },
  { error: "Event must be an object" },
);

const personSchema = (who: string) =>
  z.object(
    {
      name_bn: line(`${who}'s Bengali name`, LIMITS.name),
      name_en: line(`${who}'s English name`, LIMITS.name),
      photo: imageSchema.nullable(),
      father: line(`${who}'s father`, LIMITS.shortText),
      mother: line(`${who}'s mother`, LIMITS.shortText),
      about: line(`${who}'s intro line`, LIMITS.shortText),
    },
    { error: `${who}'s details are missing` },
  );

const storyMomentSchema = z.object(
  {
    id: idSchema,
    title: line("Story title", LIMITS.title),
    date_label: line("Story date", LIMITS.shortText),
    text: text("Story text", LIMITS.message),
  },
  { error: "Story chapter must be an object" },
);

const highlightSchema = z.object(
  {
    id: idSchema,
    time_label: line("Highlight time", LIMITS.shortText),
    title: line("Highlight title", LIMITS.title),
    description: text("Highlight description", LIMITS.address),
    icon: z.enum(HIGHLIGHT_ICONS, { error: "Choose one of the available icons" }),
  },
  { error: "Highlight must be an object" },
);

const weddingSchema = z.object(
  {
    tradition: z.enum(TRADITIONS, { error: "Choose an opening blessing" }),
    groom: personSchema("Groom"),
    bride: personSchema("Bride"),
    story_title: line("Story heading", LIMITS.title),
    story: z
      .array(storyMomentSchema, { error: "Story must be a list" })
      .max(LIMITS.story, `The story can have at most ${LIMITS.story} chapters`)
      .superRefine((items, ctx) => {
        for (const index of findDuplicateIds(items)) {
          ctx.addIssue({
            code: "custom",
            message: "Two story chapters share the same id",
            path: [index, "id"],
          });
        }
      }),
  },
  { error: "Wedding details are missing" },
);

const birthdaySchema = z.object(
  {
    honoree_name_bn: line("Bengali name", LIMITS.name),
    honoree_name_en: line("English name", LIMITS.name),
    age: z
      .number({ error: "Age must be a number or left empty" })
      .int("Age must be a whole number")
      .min(0, "Age cannot be negative")
      .max(150, "Age cannot be more than 150")
      .nullable(),
    age_label: line("Age badge", LIMITS.shortText),
    highlights: z
      .array(highlightSchema, { error: "Highlights must be a list" })
      .max(
        LIMITS.highlights,
        `The programme can have at most ${LIMITS.highlights} highlights`,
      )
      .superRefine((items, ctx) => {
        for (const index of findDuplicateIds(items)) {
          ctx.addIssue({
            code: "custom",
            message: "Two highlights share the same id",
            path: [index, "id"],
          });
        }
      }),
  },
  { error: "Birthday details are missing" },
);

const wishLetterSchema = z
  .object(
    {
      recipient_name_bn: line("Recipient's Bengali name", LIMITS.name),
      recipient_name_en: line("Recipient's English name", LIMITS.name),
      recipient_full_name: line("Full name", LIMITS.name),
      sender_name: line("Sender name", LIMITS.name),
      signature_closing: line("Signature closing", LIMITS.signatureClosing),
      hide_letter_signature: flag("Hide letter signature"),
      relation_line: line("Tagline", LIMITS.shortText),
      formal_address: flag("Formal address"),
      birthday_date: dateSchema("Birthday"),
      letter_title: line("Salutation", LIMITS.title),
      letter_body: text("Letter", LIMITS.letter),
      surprise_note: text("Surprise note", LIMITS.surpriseNote),
      surprise_lead: line("Candle reveal line", LIMITS.shortText),
      candle_count: z
        .number({ error: "Candle count must be a number" })
        .int("Candle count must be a whole number")
        .min(LIMITS.candlesMin, `Use at least ${LIMITS.candlesMin} candle`)
        .max(LIMITS.candlesMax, `Use at most ${LIMITS.candlesMax} candles`),
      voice_enabled: flag("Voiceover"),
      voice_url: optionalUrl("Voice recording link"),
      voice_srt: text("Subtitles (SRT)", LIMITS.voiceSrt),
    },
    { error: "Letter details are missing" },
  )
  .superRefine((wish, ctx) => {
    if (wish.voice_enabled && wish.voice_url === "") {
      ctx.addIssue({
        code: "custom",
        message:
          "Add the voice recording (upload an MP3, M4A or WAV, or paste its link), or switch the voiceover off",
        path: ["voice_url"],
      });
    }
    if (wish.voice_srt !== "" && parseSrt(wish.voice_srt).length === 0) {
      ctx.addIssue({
        code: "custom",
        message:
          "These subtitles could not be read. Paste the contents of a .srt file (numbered cues with times like 00:00:01,000 --> 00:00:04,000)",
        path: ["voice_srt"],
      });
    }
  });

export const invitationContentSchema = z.object(
  {
    cover: imageSchema.nullable(),
    meta_title: line("Share title", LIMITS.title),
    message: text("Invitation message", LIMITS.message),
    hosts_line: line("Hosts line", LIMITS.shortText),
    gallery_title: line("Gallery heading", LIMITS.title),
    gallery: z
      .array(imageSchema, { error: "Gallery must be a list" })
      .max(LIMITS.gallery, `The gallery can hold at most ${LIMITS.gallery} photos`),
    events: z
      .array(eventSchema, { error: "Events must be a list" })
      .max(LIMITS.events, `An invitation can have at most ${LIMITS.events} events`)
      .superRefine((items, ctx) => {
        for (const index of findDuplicateIds(items)) {
          ctx.addIssue({
            code: "custom",
            message: "Two events share the same id",
            path: [index, "id"],
          });
        }
      }),
    music_enabled: flag("Music"),
    music_url: optionalUrl("Music link"),
    rsvp_enabled: flag("RSVP"),
    wishes_enabled: flag("Wish wall"),
    contact_phone: z
      .string({ error: "Contact number must be text" })
      .overwrite(cleanLine)
      .max(40, "Contact number can be at most 40 characters")
      .refine((value) => {
        if (value === "") return true;
        const digits = normalizePhone(value);
        return digits.length >= 8 && digits.length <= 15;
      }, "Enter one valid phone number, e.g. 01712-345678"),
    wedding: weddingSchema,
    birthday: birthdaySchema,
    wish: wishLetterSchema,
  },
  { error: "Invitation content is missing" },
);

/* ------------------------------------------------------------------ *
 * Invitation
 * ------------------------------------------------------------------ */

const slugSchema = z
  .string({ error: SLUG_PROBLEM_MESSAGES.empty })
  .superRefine((value, ctx) => {
    const problem = getSlugProblem(value);
    if (problem) {
      ctx.addIssue({
        code: "custom",
        message: SLUG_PROBLEM_MESSAGES[problem],
        params: { problem },
      });
    }
  });

const EXPIRY_RULE =
  "Expiry must be empty or a date-time such as 2027-01-31T18:00:00.000Z";

/**
 * Epoch ms of an expiry value. Accepts a full ISO-8601 instant with a zone, a
 * zone-less `YYYY-MM-DDTHH:mm[:ss]` (read as Asia/Dhaka wall time, which is
 * what a `datetime-local` input produces for the admin) and a bare
 * `YYYY-MM-DD` (the link stays valid until the end of that day in Dhaka).
 */
function parseExpiry(value: string): number | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const start = dhakaToEpochMs(value);
    return start === null ? null : start + 86_400_000 - 1;
  }
  const local =
    /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(value);
  if (local) {
    if (parseHm(local[2]) === null) return null;
    const start = dhakaToEpochMs(local[1], local[2]);
    const seconds = local[3] ? Number(local[3]) : 0;
    if (start === null || seconds > 59) return null;
    const millis = local[4] ? Number(local[4].padEnd(3, "0")) : 0;
    return start + seconds * 1000 + millis;
  }
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      value,
    )
  ) {
    return null;
  }
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

/** `null` / `""` → never expires; anything else is normalised to a UTC ISO string. */
const expiresAtSchema = z
  .string({ error: EXPIRY_RULE })
  .nullable()
  .transform((value, ctx): string | null => {
    const trimmed = value?.trim() ?? "";
    if (trimmed === "") return null;
    const ms = parseExpiry(trimmed);
    const iso = ms === null ? "" : new Date(ms).toISOString();
    // Years 0001–9999 only: Postgres timestamptz cannot read year 0000 or the
    // expanded "+010000-…" form toISOString() produces beyond 9999.
    if (!/^\d{4}-/.test(iso) || iso.startsWith("0000")) {
      ctx.addIssue({ code: "custom", message: EXPIRY_RULE });
      return z.NEVER;
    }
    return iso;
  });

const invitationObject = z.object(
  {
    slug: slugSchema,
    type: z.enum(INVITATION_TYPES, { error: "Choose a valid invitation type" }),
    theme: z.enum(THEME_IDS, { error: "Choose a valid theme" }),
    title: line("Title", LIMITS.title).min(1, "Give this invitation a title"),
    is_active: flag("Link status"),
    expires_at: expiresAtSchema,
    admin_note: text("Private note", LIMITS.adminNote),
    content: invitationContentSchema,
  },
  { error: "Send the invitation as a JSON object" },
);

const THEME_MISMATCH = "This theme does not belong to the selected invitation type";

/** A complete invitation as the admin studio submits it (`InvitationInput`). */
export const invitationInputSchema = invitationObject.superRefine((value, ctx) => {
  if (!isThemeForType(value.theme, value.type)) {
    ctx.addIssue({ code: "custom", message: THEME_MISMATCH, path: ["theme"] });
  }
});

/**
 * Any subset of `InvitationInput`. `content`, when present, must be complete.
 * When both `type` and `theme` are sent they must agree; when only one is
 * sent, `updateInvitation` reconciles the stored value with `resolveTheme`.
 */
export const invitationPatchSchema = invitationObject
  .partial()
  .superRefine((value, ctx) => {
    if (
      value.type !== undefined &&
      value.theme !== undefined &&
      !isThemeForType(value.theme, value.type)
    ) {
      ctx.addIssue({ code: "custom", message: THEME_MISMATCH, path: ["theme"] });
    }
  });

/* ------------------------------------------------------------------ *
 * Guest wish / RSVP submission (guest-facing, Bengali messages)
 * ------------------------------------------------------------------ */

const bn = toBnDigits;

export const WISH_MESSAGES = {
  invalid: "তথ্যটি ঠিকভাবে পাওয়া যায়নি। পাতাটি রিফ্রেশ করে আবার চেষ্টা করুন।",
  slug: "নিমন্ত্রণপত্রটি খুঁজে পাওয়া যায়নি।",
  nameRequired: "আপনার নামটি লিখুন।",
  nameTooLong: `নামটি ${bn(LIMITS.wishName)} অক্ষরের মধ্যে লিখুন।`,
  attending: "আসছেন কি না, সেটি বেছে নিন।",
  guestCount: "অতিথির সংখ্যাটি ঠিকভাবে লিখুন।",
  guestCountMax: `অতিথির সংখ্যা সর্বোচ্চ ${bn(LIMITS.guestCountMax)} জন পর্যন্ত দেওয়া যাবে।`,
  messageTooLong: `শুভেচ্ছা বার্তাটি ${bn(LIMITS.wishMessage)} অক্ষরের মধ্যে লিখুন।`,
  messageRequired: "একটি শুভেচ্ছা বার্তা লিখুন।",
  nothingToSend: "একটি শুভেচ্ছা বার্তা লিখুন অথবা উপস্থিতি জানান।",
} as const;

/**
 * Body of `POST /api/wishes`.
 *
 * `hp` is a honeypot (must stay empty) and `elapsed_ms` the time between the
 * form appearing and the guest pressing send; both are judged by the route
 * handler, not here, so a bot learns nothing from a validation error.
 */
export const wishSubmissionSchema = z
  .object(
    {
      slug: z
        .string({ error: WISH_MESSAGES.slug })
        .refine(isValidSlug, WISH_MESSAGES.slug),
      name: z
        .string({ error: WISH_MESSAGES.nameRequired })
        .overwrite(cleanGuestLine)
        .min(1, WISH_MESSAGES.nameRequired)
        .max(LIMITS.wishName, WISH_MESSAGES.nameTooLong),
      attending: z
        .enum(ATTENDANCE_VALUES, { error: WISH_MESSAGES.attending })
        .default("unspecified"),
      guest_count: z.preprocess(
        numericInput,
        z
          .number({ error: WISH_MESSAGES.guestCount })
          .int(WISH_MESSAGES.guestCount)
          .min(0, WISH_MESSAGES.guestCount)
          .max(LIMITS.guestCountMax, WISH_MESSAGES.guestCountMax)
          .default(0),
      ),
      message: z
        .string({ error: WISH_MESSAGES.invalid })
        .overwrite(cleanGuestText)
        .max(LIMITS.wishMessage, WISH_MESSAGES.messageTooLong)
        .default(""),
      hp: z.string({ error: WISH_MESSAGES.invalid }).default(""),
      elapsed_ms: z
        .number({ error: WISH_MESSAGES.invalid })
        .min(0, WISH_MESSAGES.invalid)
        .default(0),
    },
    { error: WISH_MESSAGES.invalid },
  )
  .superRefine((value, ctx) => {
    if (value.message === "" && value.attending === "unspecified") {
      ctx.addIssue({
        code: "custom",
        message: WISH_MESSAGES.nothingToSend,
        path: ["message"],
      });
    }
  });

/* ------------------------------------------------------------------ *
 * Site settings
 * ------------------------------------------------------------------ */

const MAX_PRICE = 1_000_000;

const priceSchema = z.preprocess(
  numericInput,
  z
    .number({ error: "Enter the price in taka as a number" })
    .int("Price must be a whole number of taka")
    .min(0, "Price cannot be negative")
    .max(MAX_PRICE, `Price cannot be more than ${MAX_PRICE.toLocaleString("en-US")}`),
);

const priceShape = {
  birthday_wish: priceSchema,
  birthday_invite: priceSchema,
  wedding_standard: priceSchema,
  wedding_royal: priceSchema,
} satisfies Record<PackageId, typeof priceSchema>;

function isPlainDomain(domain: string): boolean {
  if (domain.length > 253 || /[\s@]/.test(domain)) return false;
  try {
    const url = new URL(`https://${domain}`);
    return (
      url.hostname.includes(".") &&
      url.port === "" &&
      url.username === "" &&
      url.password === "" &&
      url.pathname === "/" &&
      url.search === "" &&
      url.hash === ""
    );
  } catch {
    return false;
  }
}

function isAbsoluteHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

/** Any subset of the editable settings; every present field is normalised. */
export const settingsPatchSchema = z
  .object(
    {
      whatsapp_number: z
        .string({ error: "WhatsApp number must be text" })
        .transform((value, ctx): string => {
          const digits = normalizePhone(value);
          if (digits.length < 8 || digits.length > 15) {
            ctx.addIssue({
              code: "custom",
              message:
                "Enter a valid WhatsApp number with 8–15 digits, e.g. 01712-345678",
            });
            return z.NEVER;
          }
          return digits;
        }),
      facebook_url: z
        .string({ error: "Facebook link must be text" })
        .overwrite(cleanLine)
        .max(LIMITS.url, `Facebook link can be at most ${LIMITS.url} characters`)
        .refine(
          (value) => value === "" || isAbsoluteHttpUrl(value),
          "Facebook link must be empty or start with http:// or https://",
        ),
      domain: z
        .string({ error: "Domain must be text" })
        .transform((value, ctx): string => {
          const domain = cleanDomain(value);
          if (!isPlainDomain(domain)) {
            ctx.addIssue({
              code: "custom",
              message: "Enter a domain such as priyochithi.com (no path or port)",
            });
            return z.NEVER;
          }
          return domain;
        }),
      prices: z.object(priceShape, {
        error: "Send a price for every package",
      }),
    },
    { error: "Send the settings as a JSON object" },
  )
  .partial();

/* ------------------------------------------------------------------ *
 * Admin login
 * ------------------------------------------------------------------ */

export const loginSchema = z.object(
  {
    password: z
      .string({ error: "Enter the admin password" })
      .min(1, "Enter the admin password")
      .max(200, "That password is too long"),
  },
  { error: "Enter the admin password" },
);

/* ------------------------------------------------------------------ *
 * Error mapping
 * ------------------------------------------------------------------ */

/** Key used in `ApiError.fields` for a problem that belongs to the form as a whole. */
export const FORM_ERROR_KEY = "_form";

/**
 * Flatten a zod error into `ApiError.fields`: dotted path → first message,
 * e.g. `{ "content.events.0.date": "…" }`.
 */
export function zodErrorToFields(error: {
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>;
}): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : FORM_ERROR_KEY;
    if (!(key in fields)) fields[key] = issue.message;
  }
  return fields;
}

/* ------------------------------------------------------------------ *
 * Inferred types + drift guards
 * ------------------------------------------------------------------ */

export type InvitationInputData = z.output<typeof invitationInputSchema>;
export type InvitationPatchData = z.output<typeof invitationPatchSchema>;
/** A validated, cleaned wish submission. */
export type WishSubmission = z.output<typeof wishSubmissionSchema>;
/** What the guest form may send (`attending`, `guest_count`, `message`, `hp`, `elapsed_ms` are optional). */
export type WishSubmissionInput = z.input<typeof wishSubmissionSchema>;
export type SettingsPatchData = z.output<typeof settingsPatchSchema>;
export type LoginInput = z.output<typeof loginSchema>;

type Assignable<From, To> = [From] extends [To] ? true : false;
type Expect<T extends true> = T;

/**
 * Compile-time proof that the schemas and the domain model in `lib/types.ts`
 * cannot drift apart: if a field is added, renamed or retyped on one side
 * only, `tsc` fails on this type.
 */
export type SchemaContract = [
  Expect<Assignable<InvitationInputData, InvitationInput>>,
  Expect<Assignable<InvitationInput, z.input<typeof invitationInputSchema>>>,
  Expect<Assignable<InvitationPatchData, InvitationPatch>>,
  Expect<Assignable<InvitationPatch, z.input<typeof invitationPatchSchema>>>,
  Expect<Assignable<SettingsPatchData, SiteSettingsPatch>>,
  Expect<
    Assignable<
      Pick<WishSubmission, "name" | "attending" | "guest_count" | "message">,
      Omit<GuestWishInput, "invitation_id">
    >
  >,
];
