/**
 * Priyo Chithi — core domain model.
 *
 * Shared by server and client code. Keep this file free of runtime imports so
 * it can be pulled into any bundle. Every value here is plain JSON: it is
 * stored in the local JSON database, in Supabase `jsonb` columns, passed
 * through `"use cache"` boundaries and posted between the admin studio and
 * its live-preview iframe.
 */

/* ------------------------------------------------------------------ *
 * Invitation types & themes
 * ------------------------------------------------------------------ */

export const INVITATION_TYPES = [
  "wedding",
  "birthday_invite",
  "birthday_wish",
] as const;
export type InvitationType = (typeof INVITATION_TYPES)[number];

/** Each invitation type ships exactly two switchable premium themes. */
export const THEMES_BY_TYPE = {
  wedding: ["royal_maroon", "emerald_ivory"],
  birthday_invite: ["pastel_joy", "midnight_gold"],
  birthday_wish: ["rose_letter", "starry_night"],
} as const satisfies Record<InvitationType, readonly [string, string]>;

export type ThemeId = (typeof THEMES_BY_TYPE)[InvitationType][number];

export const THEME_IDS: readonly ThemeId[] = [
  ...THEMES_BY_TYPE.wedding,
  ...THEMES_BY_TYPE.birthday_invite,
  ...THEMES_BY_TYPE.birthday_wish,
];

/** Opening blessing shown at the top of a wedding invitation. */
export const TRADITIONS = ["islamic", "hindu", "universal"] as const;
export type Tradition = (typeof TRADITIONS)[number];

/* ------------------------------------------------------------------ *
 * Content building blocks
 * ------------------------------------------------------------------ */

/** An uploaded (or seeded) picture. `url` is a site-relative path or an absolute http(s) URL. */
export interface ImageAsset {
  url: string;
  /** Intrinsic pixel size when known — lets galleries reserve space and avoid layout shift. */
  width: number | null;
  height: number | null;
  /** Optional Bengali caption (polaroid text, gallery lightbox). */
  caption: string;
}

/**
 * One scheduled event (গায়ে হলুদ, শুভ বিবাহ, বৌভাত, জন্মদিনের পার্টি…).
 * Dates and times are wall-clock values in Asia/Dhaka (UTC+06:00, no DST).
 */
export interface EventItem {
  id: string;
  title: string;
  /** `YYYY-MM-DD`, or `""` when not decided yet. */
  date: string;
  /** `HH:mm` 24-hour, or `""` when not decided yet. */
  time: string;
  venue: string;
  address: string;
  /** Optional Google Maps link. When empty a search link is built from venue + address. */
  maps_url: string;
  dress_code: string;
  /** Optional short extra line (e.g. "মধ্যাহ্নভোজের আয়োজন থাকবে"). */
  note: string;
  /** The countdown targets the main event (falls back to the first dated event). */
  is_main: boolean;
}

export interface PersonProfile {
  name_bn: string;
  name_en: string;
  photo: ImageAsset | null;
  father: string;
  mother: string;
  /** Optional one-liner under the name (e.g. "জ্যেষ্ঠ পুত্র"). */
  about: string;
}

/** A chapter of the couple's story timeline. */
export interface StoryMoment {
  id: string;
  title: string;
  /** Free-form Bengali label, e.g. "বসন্ত ২০২২". */
  date_label: string;
  text: string;
}

export const HIGHLIGHT_ICONS = [
  "cake",
  "gift",
  "music",
  "games",
  "food",
  "camera",
  "balloon",
  "sparkles",
] as const;
export type HighlightIcon = (typeof HIGHLIGHT_ICONS)[number];

/** A fun moment in a birthday party programme. */
export interface PartyHighlight {
  id: string;
  /** Free-form Bengali label, e.g. "বিকাল ৫:৩০". */
  time_label: string;
  title: string;
  description: string;
  icon: HighlightIcon;
}

/* ------------------------------------------------------------------ *
 * Type-specific content
 * ------------------------------------------------------------------ */

export interface WeddingContent {
  tradition: Tradition;
  groom: PersonProfile;
  bride: PersonProfile;
  story_title: string;
  story: StoryMoment[];
}

export interface BirthdayInviteContent {
  honoree_name_bn: string;
  honoree_name_en: string;
  /** Age being celebrated; drives the "৫ম জন্মদিন" badge. `null` hides the number. */
  age: number | null;
  /** Optional badge override. Empty → generated from `age`. */
  age_label: string;
  highlights: PartyHighlight[];
}

export interface BirthdayWishContent {
  recipient_name_bn: string;
  recipient_name_en: string;
  /**
   * Optional full / formal Bengali name shown as a quiet subtitle under the
   * display name in the hero and on the envelope, e.g. "মালিহা সুলতানা আখি"
   * when `recipient_name_bn` is a pet name. `""` hides it.
   */
  recipient_full_name: string;
  /** Signature: "ভালোবাসাসহ — {sender_name}". */
  sender_name: string;
  /**
   * Closing words before the sender's name in the hero and letter signatures.
   * `""` → the default "ভালোবাসাসহ —".
   */
  signature_closing: string;
  /**
   * The letter body already ends with its own sign-off (e.g. "... দিনাজপুরের সেই মানুষটা"),
   * so the separate closing signature under the letter is not shown. The wax seal and the
   * hero signature stay. `false` → shown.
   */
  hide_letter_signature: boolean;
  /** Optional tagline under the name, e.g. "আমার সবচেয়ে প্রিয় মানুষ". */
  relation_line: string;
  /**
   * Address the recipient as আপনি instead of তুমি in the page's own copy
   * (envelope hint, meta title/description, headings, default surprise note).
   * The letter text itself is never changed. `false` keeps the তুমি voice.
   */
  formal_address: boolean;
  /** `YYYY-MM-DD` or `""`. */
  birthday_date: string;
  /** Salutation that opens the letter, e.g. "প্রিয় তানিয়া,". */
  letter_title: string;
  /** Letter paragraphs separated by blank lines. */
  letter_body: string;
  /** Hidden note revealed after every candle is blown out. */
  surprise_note: string;
  /**
   * Status line shown the moment the last candle goes out (replaces the
   * default "সব মোমবাতি নিভে গেছে! নিচে একটা ছোট্ট চমক খুলে গেছে।"). `""` → default.
   */
  surprise_lead: string;
  /** Number of candles on the cake (1–7). */
  candle_count: number;
  /**
   * Voiceover narration of the letter. Absent in older stored JSON — the
   * normaliser fills `false` / `""`, so existing wishes keep working untouched.
   */
  voice_enabled: boolean;
  /** MP3 / M4A / WAV link: a site path (`/audio/…`, `/uploads/…`) or an http(s) URL. */
  voice_url: string;
  /**
   * Raw SubRip (.srt) subtitles for the recording. Each cue's time range is
   * aligned onto the matching phrases of `letter_title` + `letter_body` to
   * highlight the line being spoken. `""` → the voice plays without highlighting.
   */
  voice_srt: string;
}

/**
 * Everything an invitation page can show.
 *
 * Common fields live at the top level; each type keeps its own sub-object.
 * All three sub-objects are always present so that switching the event type
 * in the admin studio never loses what was already typed.
 *
 * - `cover`   — couple photo (wedding) / honoree portrait (birthday invite) /
 *               recipient portrait (birthday wish). Also used on the share card.
 * - `message` — the poetic Bengali invitation or greeting copy under the hero.
 * - `gallery` — photo gallery; rendered as polaroids with captions on wish pages.
 * - `events`  — schedule cards (wedding & birthday invite only).
 */
export interface InvitationContent {
  cover: ImageAsset | null;
  /**
   * Optional custom `<title>` / og:title / link-preview title. `""` → the
   * generated title (e.g. "শুভ জন্মদিন, তানিয়া — তোমার জন্য একটি চিঠি").
   */
  meta_title: string;
  message: string;
  /** "নিবেদনে — উভয় পরিবার" / "আমন্ত্রণে — আরিয়ানের বাবা ও মা". */
  hosts_line: string;
  gallery_title: string;
  gallery: ImageAsset[];
  events: EventItem[];
  music_enabled: boolean;
  /** Optional custom audio URL. Empty → a gentle synthesized melody is used. */
  music_url: string;
  /** Show the "উপস্থিত থাকব / থাকতে পারব না" + guest-count fields. */
  rsvp_enabled: boolean;
  /** Show the guest wish wall and its form. */
  wishes_enabled: boolean;
  /** Optional contact number shown with the schedule. */
  contact_phone: string;
  wedding: WeddingContent;
  birthday: BirthdayInviteContent;
  wish: BirthdayWishContent;
}

/* ------------------------------------------------------------------ *
 * Invitation
 * ------------------------------------------------------------------ */

export interface Invitation {
  id: string;
  /** URL path segment: `priyochithi.com/{slug}`. Lowercase a–z, 0–9 and hyphens. */
  slug: string;
  type: InvitationType;
  theme: ThemeId;
  /** Admin-facing label, e.g. "রনি ও সাদিয়া — বিয়ে". */
  title: string;
  /** Paused links show a graceful branded "unavailable" page. */
  is_active: boolean;
  /** ISO-8601 UTC instant after which the link is treated as expired. `null` = never. */
  expires_at: string | null;
  /** Seeded showcase page (featured on the landing page). */
  is_demo: boolean;
  /** Private admin memo (client phone, package, payment…). Never sent to public pages. */
  admin_note: string;
  content: InvitationContent;
  created_at: string;
  updated_at: string;
}

/** The shape public pages and client components receive — private fields removed. */
export type PublicInvitation = Omit<Invitation, "admin_note">;

/** Fields the admin can set when creating an invitation. */
export interface InvitationInput {
  slug: string;
  type: InvitationType;
  theme: ThemeId;
  title: string;
  is_active: boolean;
  expires_at: string | null;
  admin_note: string;
  content: InvitationContent;
}

export type InvitationPatch = Partial<InvitationInput>;

export type InvitationAvailability = "live" | "paused" | "expired";

/* ------------------------------------------------------------------ *
 * Guest wishes & RSVP
 * ------------------------------------------------------------------ */

export const ATTENDANCE_VALUES = ["yes", "no", "unspecified"] as const;
/** `unspecified` is used when RSVP is disabled (wish-only submissions). */
export type Attendance = (typeof ATTENDANCE_VALUES)[number];

export interface GuestWish {
  id: string;
  invitation_id: string;
  name: string;
  attending: Attendance;
  /** Number of people coming (0 when not attending / unspecified). */
  guest_count: number;
  message: string;
  created_at: string;
}

export interface GuestWishInput {
  invitation_id: string;
  name: string;
  attending: Attendance;
  guest_count: number;
  message: string;
}

/** Aggregates shown on the admin dashboard. */
export interface WishStats {
  total: number;
  attending_yes: number;
  attending_no: number;
  /** Sum of `guest_count` across "yes" responses. */
  guests: number;
}

export interface InvitationSummary extends Invitation {
  stats: WishStats;
}

/* ------------------------------------------------------------------ *
 * Site settings
 * ------------------------------------------------------------------ */

export const PACKAGE_IDS = [
  "birthday_wish",
  "birthday_invite",
  "wedding_standard",
  "wedding_royal",
] as const;
export type PackageId = (typeof PACKAGE_IDS)[number];

export interface SiteSettings {
  /** Business WhatsApp number, digits only with country code (e.g. "8801712345678"). */
  whatsapp_number: string;
  facebook_url: string;
  /** Display domain without protocol, e.g. "priyochithi.com". */
  domain: string;
  /** Package prices in BDT. */
  prices: Record<PackageId, number>;
  updated_at: string;
}

export type SiteSettingsPatch = Partial<Omit<SiteSettings, "updated_at">>;

/** The subset of settings that public client components may receive. */
export type PublicBrand = Pick<
  SiteSettings,
  "whatsapp_number" | "facebook_url" | "domain"
>;

/* ------------------------------------------------------------------ *
 * API envelope (all JSON route handlers)
 * ------------------------------------------------------------------ */

export interface ApiError {
  /** Stable machine code, e.g. "unauthorized", "validation_failed", "slug_taken". */
  code: string;
  /** Human-readable message (Bengali for public endpoints, English for admin). */
  message: string;
  /** Per-field validation messages keyed by dotted path. */
  fields?: Record<string, string>;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiError };
