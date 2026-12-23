import {
  bnGenitive,
  bnOrdinal,
  dhakaToEpochMs,
  epochMsToDhakaYmd,
  formatBnDateLong,
  formatBnTime,
} from "./bn";
import { LIMITS } from "./constants";
import { getDefaultThemeId, isThemeForType } from "./themes";
import {
  ATTENDANCE_VALUES,
  HIGHLIGHT_ICONS,
  INVITATION_TYPES,
  TRADITIONS,
  type Attendance,
  type BirthdayInviteContent,
  type BirthdayWishContent,
  type EventItem,
  type GuestWish,
  type HighlightIcon,
  type ImageAsset,
  type Invitation,
  type InvitationAvailability,
  type InvitationContent,
  type InvitationType,
  type PartyHighlight,
  type PersonProfile,
  type PublicInvitation,
  type StoryMoment,
  type ThemeId,
  type Tradition,
  type WeddingContent,
} from "./types";

/**
 * Pure helpers around the invitation model: labels, empty/default content,
 * defensive normalisation of stored JSON, and everything that is *derived*
 * from an invitation (display names, countdown target, share copy…).
 *
 * Nothing here reads the clock — functions that need "now" take it as an
 * argument — so the module is safe in Server Components, `"use cache"`
 * scopes and Client Components alike.
 */

/* ------------------------------------------------------------------ *
 * Labels
 * ------------------------------------------------------------------ */

export const TYPE_LABELS: Record<
  InvitationType,
  { bn: string; en: string; short_bn: string }
> = {
  wedding: { bn: "বিয়ের নিমন্ত্রণ", en: "Marriage Invite", short_bn: "বিয়ে" },
  birthday_invite: {
    bn: "জন্মদিনের নিমন্ত্রণ",
    en: "Birthday Invite",
    short_bn: "জন্মদিন",
  },
  birthday_wish: {
    bn: "জন্মদিনের শুভেচ্ছা",
    en: "Birthday Wish",
    short_bn: "শুভেচ্ছা",
  },
};

export const BLESSINGS: Record<
  Tradition,
  { text: string; label_bn: string; label_en: string }
> = {
  islamic: {
    text: "বিসমিল্লাহির রাহমানির রাহিম",
    label_bn: "ইসলামিক",
    label_en: "Islamic",
  },
  hindu: {
    text: "শ্রী শ্রী প্রজাপতয়ে নমঃ",
    label_bn: "সনাতন",
    label_en: "Hindu",
  },
  universal: {
    text: "শুভ বিবাহের সাদর আমন্ত্রণ",
    label_bn: "সর্বজনীন",
    label_en: "Universal",
  },
};

/** Wedding and birthday-invite pages have a schedule, RSVP and countdown. */
export function hasEvents(type: InvitationType): boolean {
  return type === "wedding" || type === "birthday_invite";
}

/* ------------------------------------------------------------------ *
 * Empty / default content
 * ------------------------------------------------------------------ */

export function createEmptyPerson(): PersonProfile {
  return {
    name_bn: "",
    name_en: "",
    photo: null,
    father: "",
    mother: "",
    about: "",
  };
}

/** Pass an id generated in an event handler (see `createId` in lib/utils). */
export function createEmptyEvent(
  id: string,
  overrides: Partial<EventItem> = {},
): EventItem {
  return {
    id,
    title: "",
    date: "",
    time: "",
    venue: "",
    address: "",
    maps_url: "",
    dress_code: "",
    note: "",
    is_main: false,
    ...overrides,
  };
}

export function createEmptyStoryMoment(id: string): StoryMoment {
  return { id, title: "", date_label: "", text: "" };
}

export function createEmptyHighlight(id: string): PartyHighlight {
  return { id, time_label: "", title: "", description: "", icon: "sparkles" };
}

export function createEmptyWedding(): WeddingContent {
  return {
    tradition: "islamic",
    groom: createEmptyPerson(),
    bride: createEmptyPerson(),
    story_title: "",
    story: [],
  };
}

export function createEmptyBirthday(): BirthdayInviteContent {
  return {
    honoree_name_bn: "",
    honoree_name_en: "",
    age: null,
    age_label: "",
    highlights: [],
  };
}

export function createEmptyWish(): BirthdayWishContent {
  return {
    recipient_name_bn: "",
    recipient_name_en: "",
    recipient_full_name: "",
    sender_name: "",
    signature_closing: "",
    hide_letter_signature: false,
    relation_line: "",
    formal_address: false,
    birthday_date: "",
    letter_title: "",
    letter_body: "",
    surprise_note: "",
    surprise_lead: "",
    candle_count: 5,
    voice_enabled: false,
    voice_url: "",
    voice_srt: "",
  };
}

export function createEmptyContent(): InvitationContent {
  return {
    cover: null,
    meta_title: "",
    message: "",
    hosts_line: "",
    gallery_title: "",
    gallery: [],
    events: [],
    music_enabled: true,
    music_url: "",
    rsvp_enabled: true,
    wishes_enabled: true,
    contact_phone: "",
    wedding: createEmptyWedding(),
    birthday: createEmptyBirthday(),
    wish: createEmptyWish(),
  };
}

/* ------------------------------------------------------------------ *
 * Defensive normalisation
 *
 * Stored JSON (local file, Supabase jsonb) and postMessage payloads are
 * untrusted in shape. These functions always return complete, well-typed
 * objects so rendering code never has to null-check missing fields.
 * ------------------------------------------------------------------ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function normalizeImage(value: unknown): ImageAsset | null {
  if (!isRecord(value)) return null;
  const url = str(value.url).trim();
  if (!url) return null;
  return {
    url,
    width: finiteOrNull(value.width),
    height: finiteOrNull(value.height),
    caption: str(value.caption),
  };
}

function normalizePerson(value: unknown): PersonProfile {
  const raw = isRecord(value) ? value : {};
  return {
    name_bn: str(raw.name_bn),
    name_en: str(raw.name_en),
    photo: normalizeImage(raw.photo),
    father: str(raw.father),
    mother: str(raw.mother),
    about: str(raw.about),
  };
}

function normalizeEvent(value: unknown, index: number): EventItem {
  const raw = isRecord(value) ? value : {};
  return {
    id: str(raw.id) || `event-${index + 1}`,
    title: str(raw.title),
    date: str(raw.date),
    time: str(raw.time),
    venue: str(raw.venue),
    address: str(raw.address),
    maps_url: str(raw.maps_url),
    dress_code: str(raw.dress_code),
    note: str(raw.note),
    is_main: bool(raw.is_main, false),
  };
}

function normalizeStory(value: unknown, index: number): StoryMoment {
  const raw = isRecord(value) ? value : {};
  return {
    id: str(raw.id) || `story-${index + 1}`,
    title: str(raw.title),
    date_label: str(raw.date_label),
    text: str(raw.text),
  };
}

function normalizeHighlight(value: unknown, index: number): PartyHighlight {
  const raw = isRecord(value) ? value : {};
  const icon = str(raw.icon);
  return {
    id: str(raw.id) || `highlight-${index + 1}`,
    time_label: str(raw.time_label),
    title: str(raw.title),
    description: str(raw.description),
    icon: (HIGHLIGHT_ICONS as readonly string[]).includes(icon)
      ? (icon as HighlightIcon)
      : "sparkles",
  };
}

/** Complete an arbitrary stored value into a full `InvitationContent`. */
export function normalizeContent(value: unknown): InvitationContent {
  const raw = isRecord(value) ? value : {};
  const wedding = isRecord(raw.wedding) ? raw.wedding : {};
  const birthday = isRecord(raw.birthday) ? raw.birthday : {};
  const wish = isRecord(raw.wish) ? raw.wish : {};

  const tradition = str(wedding.tradition);
  const age = finiteOrNull(birthday.age);
  const candles = finiteOrNull(wish.candle_count);

  return {
    cover: normalizeImage(raw.cover),
    meta_title: str(raw.meta_title),
    message: str(raw.message),
    hosts_line: str(raw.hosts_line),
    gallery_title: str(raw.gallery_title),
    gallery: list(raw.gallery)
      .map(normalizeImage)
      .filter((image): image is ImageAsset => image !== null)
      .slice(0, LIMITS.gallery),
    events: list(raw.events).map(normalizeEvent).slice(0, LIMITS.events),
    music_enabled: bool(raw.music_enabled, true),
    music_url: str(raw.music_url),
    rsvp_enabled: bool(raw.rsvp_enabled, true),
    wishes_enabled: bool(raw.wishes_enabled, true),
    contact_phone: str(raw.contact_phone),
    wedding: {
      tradition: (TRADITIONS as readonly string[]).includes(tradition)
        ? (tradition as Tradition)
        : "islamic",
      groom: normalizePerson(wedding.groom),
      bride: normalizePerson(wedding.bride),
      story_title: str(wedding.story_title),
      story: list(wedding.story).map(normalizeStory).slice(0, LIMITS.story),
    },
    birthday: {
      honoree_name_bn: str(birthday.honoree_name_bn),
      honoree_name_en: str(birthday.honoree_name_en),
      age: age !== null && age >= 0 && age <= 150 ? Math.trunc(age) : null,
      age_label: str(birthday.age_label),
      highlights: list(birthday.highlights)
        .map(normalizeHighlight)
        .slice(0, LIMITS.highlights),
    },
    wish: {
      recipient_name_bn: str(wish.recipient_name_bn),
      recipient_name_en: str(wish.recipient_name_en),
      recipient_full_name: str(wish.recipient_full_name),
      sender_name: str(wish.sender_name),
      signature_closing: str(wish.signature_closing),
      hide_letter_signature: bool(wish.hide_letter_signature, false),
      relation_line: str(wish.relation_line),
      formal_address: bool(wish.formal_address, false),
      birthday_date: str(wish.birthday_date),
      letter_title: str(wish.letter_title),
      letter_body: str(wish.letter_body),
      surprise_note: str(wish.surprise_note),
      surprise_lead: str(wish.surprise_lead),
      candle_count:
        candles !== null
          ? Math.min(
              LIMITS.candlesMax,
              Math.max(LIMITS.candlesMin, Math.trunc(candles)),
            )
          : 5,
      voice_enabled: bool(wish.voice_enabled, false),
      voice_url: str(wish.voice_url),
      voice_srt: str(wish.voice_srt),
    },
  };
}

/** Complete an arbitrary stored value into a full `Invitation` (or `null` if unusable). */
export function normalizeInvitation(value: unknown): Invitation | null {
  if (!isRecord(value)) return null;
  const id = str(value.id);
  const slug = str(value.slug);
  if (!id || !slug) return null;

  const rawType = str(value.type);
  const type = (INVITATION_TYPES as readonly string[]).includes(rawType)
    ? (rawType as InvitationType)
    : "wedding";
  const rawTheme = str(value.theme);
  const theme = isThemeForType(rawTheme, type)
    ? (rawTheme as ThemeId)
    : getDefaultThemeId(type);
  const expires = str(value.expires_at);
  const created = str(value.created_at) || "1970-01-01T00:00:00.000Z";

  return {
    id,
    slug,
    type,
    theme,
    title: str(value.title),
    is_active: bool(value.is_active, true),
    expires_at: expires && !Number.isNaN(Date.parse(expires)) ? expires : null,
    is_demo: bool(value.is_demo, false),
    admin_note: str(value.admin_note),
    content: normalizeContent(value.content),
    created_at: created,
    updated_at: str(value.updated_at) || created,
  };
}

/** Complete an arbitrary stored value into a `GuestWish` (or `null` if unusable). */
export function normalizeWish(value: unknown): GuestWish | null {
  if (!isRecord(value)) return null;
  const id = str(value.id);
  const invitationId = str(value.invitation_id);
  if (!id || !invitationId) return null;
  const attending = str(value.attending);
  const guests = finiteOrNull(value.guest_count);
  return {
    id,
    invitation_id: invitationId,
    name: str(value.name),
    attending: (ATTENDANCE_VALUES as readonly string[]).includes(attending)
      ? (attending as Attendance)
      : "unspecified",
    guest_count:
      guests !== null
        ? Math.min(LIMITS.guestCountMax, Math.max(0, Math.trunc(guests)))
        : 0,
    message: str(value.message),
    created_at: str(value.created_at) || "1970-01-01T00:00:00.000Z",
  };
}

/** Strip private admin fields before data leaves the server for a public page. */
export function toPublicInvitation(invitation: Invitation): PublicInvitation {
  const { admin_note: _adminNote, ...rest } = invitation;
  void _adminNote;
  return rest;
}

/* ------------------------------------------------------------------ *
 * Derived values
 * ------------------------------------------------------------------ */

type Nameable = Pick<Invitation, "type" | "title" | "content">;

/** Bengali name shown on the envelope, hero and share card: "রনি ও সাদিয়া". */
export function getDisplayName(invitation: Nameable): string {
  const { content, type } = invitation;
  let name = "";
  if (type === "wedding") {
    name = [content.wedding.groom.name_bn, content.wedding.bride.name_bn]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(" ও ");
  } else if (type === "birthday_invite") {
    name = content.birthday.honoree_name_bn.trim();
  } else {
    name = content.wish.recipient_name_bn.trim();
  }
  return name || invitation.title.trim();
}

/** Optional Latin name line: "Rony & Sadia". Empty when not provided. */
export function getDisplayNameEn(invitation: Nameable): string {
  const { content, type } = invitation;
  if (type === "wedding") {
    return [content.wedding.groom.name_en, content.wedding.bride.name_en]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(" & ");
  }
  if (type === "birthday_invite") return content.birthday.honoree_name_en.trim();
  return content.wish.recipient_name_en.trim();
}

/** Birthday badge: custom label, else "৫ম জন্মদিন", else "শুভ জন্মদিন". */
export function getAgeLabel(birthday: BirthdayInviteContent): string {
  const custom = birthday.age_label.trim();
  if (custom) return custom;
  if (birthday.age !== null && birthday.age > 0) {
    return `${bnOrdinal(birthday.age)} জন্মদিন`;
  }
  return "শুভ জন্মদিন";
}

/** Epoch ms of an event's start in Dhaka, or `null` when it has no valid date. */
export function getEventStartMs(event: EventItem): number | null {
  return dhakaToEpochMs(event.date, event.time);
}

/** Events in chronological order; undated events keep their position at the end. */
export function getSortedEvents(events: EventItem[]): EventItem[] {
  return events
    .map((event, index) => ({ event, index, start: getEventStartMs(event) }))
    .sort((a, b) => {
      if (a.start === null && b.start === null) return a.index - b.index;
      if (a.start === null) return 1;
      if (b.start === null) return -1;
      return a.start - b.start || a.index - b.index;
    })
    .map((entry) => entry.event);
}

/** The event the countdown points at: flagged main → first dated → first. */
export function getMainEvent(
  invitation: Pick<Invitation, "type" | "content">,
): EventItem | null {
  if (!hasEvents(invitation.type)) return null;
  const { events } = invitation.content;
  if (events.length === 0) return null;
  return (
    events.find((event) => event.is_main && getEventStartMs(event) !== null) ??
    events.find((event) => getEventStartMs(event) !== null) ??
    events[0]
  );
}

/** Epoch ms the live countdown targets, or `null` when there is nothing to count to. */
export function getCountdownTargetMs(
  invitation: Pick<Invitation, "type" | "content">,
): number | null {
  const main = getMainEvent(invitation);
  return main ? getEventStartMs(main) : null;
}

/** `শুক্রবার, ১৫ জানুয়ারি ২০২৭ · সন্ধ্যা ৭টা` — either part may be missing. */
export function formatEventWhen(
  event: Pick<EventItem, "date" | "time">,
): string {
  return [formatBnDateLong(event.date), formatBnTime(event.time)]
    .filter(Boolean)
    .join(" · ");
}

/** Whether a link can currently be shown. Pass the current time explicitly. */
export function getAvailability(
  invitation: Pick<Invitation, "is_active" | "expires_at">,
  nowMs: number,
): InvitationAvailability {
  if (!invitation.is_active) return "paused";
  if (invitation.expires_at) {
    const expires = Date.parse(invitation.expires_at);
    if (!Number.isNaN(expires) && expires <= nowMs) return "expired";
  }
  return "live";
}

/* ------------------------------------------------------------------ *
 * Copy derived from an invitation
 * ------------------------------------------------------------------ */

export interface EnvelopeCopy {
  /** Small line above the name: "শুভ বিবাহ" / "৫ম জন্মদিন" / "শুভ জন্মদিন". */
  eyebrow: string;
  /** Couple / honoree / recipient name. */
  name: string;
  /** Line under the name. */
  hint: string;
  /**
   * Quiet line under the hint: the recipient's full / formal name on wish
   * pages (`""` hides it); always `""` for the other types.
   */
  detail: string;
  /** Wax-seal button label. */
  action: string;
}

export function getEnvelopeCopy(invitation: Nameable): EnvelopeCopy {
  const name = getDisplayName(invitation);
  if (invitation.type === "wedding") {
    return {
      eyebrow: "শুভ বিবাহ",
      name,
      hint: "আপনার জন্য একটি নিমন্ত্রণপত্র",
      detail: "",
      action: "চিঠি খুলুন",
    };
  }
  if (invitation.type === "birthday_invite") {
    return {
      eyebrow: getAgeLabel(invitation.content.birthday),
      name,
      hint: "আপনার জন্য একটি আনন্দের নিমন্ত্রণ",
      detail: "",
      action: "চিঠি খুলুন",
    };
  }
  return {
    eyebrow: "শুভ জন্মদিন",
    name,
    hint: invitation.content.wish.formal_address
      ? "শুধু আপনার জন্য লেখা একটি চিঠি"
      : "শুধু তোমার জন্য লেখা একটি চিঠি",
    detail: invitation.content.wish.recipient_full_name.trim(),
    action: "চিঠি খুলুন",
  };
}

/** `<title>` / og:title for a public invitation page. */
export function getMetaTitle(invitation: Nameable): string {
  const custom = invitation.content.meta_title.trim();
  if (custom) return custom;

  const name = getDisplayName(invitation);
  if (invitation.type === "wedding") {
    return name ? `${name} — শুভ বিবাহের নিমন্ত্রণ` : "শুভ বিবাহের নিমন্ত্রণ";
  }
  if (invitation.type === "birthday_invite") {
    const label = getAgeLabel(invitation.content.birthday);
    return name
      ? `${bnGenitive(name)} ${label} — সাদর নিমন্ত্রণ`
      : `${label} — সাদর নিমন্ত্রণ`;
  }
  const closing = invitation.content.wish.formal_address
    ? "আপনার জন্য একটি চিঠি"
    : "তোমার জন্য একটি চিঠি";
  return name ? `শুভ জন্মদিন, ${name} — ${closing}` : `শুভ জন্মদিন — ${closing}`;
}

/** meta description / og:description for a public invitation page. */
export function getMetaDescription(invitation: Nameable): string {
  const name = getDisplayName(invitation);
  const { content, type } = invitation;

  if (type === "birthday_wish") {
    // Same voice as the title and the envelope: spoken to the birthday person.
    const sender = content.wish.sender_name.trim();
    const from = sender ? `${bnGenitive(sender)} লেখা, ` : "";
    const invite = content.wish.formal_address
      ? "খামটি খুলে দেখুন।"
      : "খামটি খুলে দেখো।";
    return `${from}ভালোবাসায় মোড়া একটি জন্মদিনের চিঠি — ${invite}`;
  }

  const main = getMainEvent(invitation);
  const when = main ? formatEventWhen(main) : "";
  const where = main ? main.venue.trim() : "";
  const details = [when, where].filter(Boolean).join(" · ");
  const tail = details ? ` ${details}।` : "";

  if (type === "wedding") {
    const whose = name ? `${bnGenitive(name)} শুভ বিবাহে` : "শুভ বিবাহে";
    return `${whose} আপনি সপরিবারে আমন্ত্রিত।${tail} চিঠিটি খুলে বিস্তারিত দেখুন।`;
  }

  const label = getAgeLabel(content.birthday);
  const whose = name ? `${bnGenitive(name)} ${label}` : label;
  return `${whose} উপলক্ষে আনন্দ আয়োজনে আপনি আমন্ত্রিত।${tail} চিঠিটি খুলে বিস্তারিত দেখুন।`;
}

/* ------------------------------------------------------------------ *
 * Evergreen demo dates
 * ------------------------------------------------------------------ */

const DAY_MS = 86_400_000;

/**
 * Showcase pages should always count down to something. When every dated
 * event of a *demo* invitation is in the past, shift all of its events
 * forward by whole weeks (weekdays stay the same) so the main event lands
 * roughly five weeks ahead. Non-demo invitations are returned untouched.
 */
export function withEvergreenDemoDates<T extends PublicInvitation | Invitation>(
  invitation: T,
  nowMs: number,
): T {
  if (!invitation.is_demo || !hasEvents(invitation.type)) return invitation;
  const starts = invitation.content.events
    .map(getEventStartMs)
    .filter((ms): ms is number => ms !== null);
  if (starts.length === 0) return invitation;

  const main = getMainEvent(invitation);
  const mainStart = (main && getEventStartMs(main)) ?? Math.max(...starts);
  if (mainStart > nowMs) return invitation;

  const weeks = Math.ceil((nowMs + 35 * DAY_MS - mainStart) / (7 * DAY_MS));
  const shiftMs = weeks * 7 * DAY_MS;

  return {
    ...invitation,
    content: {
      ...invitation.content,
      events: invitation.content.events.map((event) => {
        const start = dhakaToEpochMs(event.date);
        if (start === null) return event;
        return { ...event, date: epochMsToDhakaYmd(start + shiftMs) };
      }),
    },
  };
}
