import { epochMsToDhakaParts } from "@/lib/bn";
import {
  createEmptyContent,
  getDisplayName,
  hasEvents,
  TYPE_LABELS,
} from "@/lib/invitation";
import { slugify } from "@/lib/slug";
import { getDefaultThemeId, isThemeForType } from "@/lib/themes";
import type {
  Invitation,
  InvitationContent,
  InvitationInput,
  InvitationType,
  PublicInvitation,
} from "@/lib/types";

/**
 * Pure state helpers for the invitation studio. Nothing here reads the clock
 * or generates ids, so every function is safe to call while rendering.
 */

/**
 * What the studio edits. Identical to `InvitationInput` except the expiry,
 * which is kept as the `datetime-local` value the admin typed (Asia/Dhaka
 * wall time, `""` = never). `invitationInputSchema` turns it into UTC ISO.
 */
export interface StudioDraft extends Omit<InvitationInput, "expires_at"> {
  expires_local: string;
}

/** Whether the slug / title still follow the names automatically. */
export interface AutoFlags {
  slug: boolean;
  title: boolean;
}

/** The saved invitation the studio was opened with (edit mode only). */
export interface StudioSaved {
  id: string;
  slug: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export function createNewDraft(): StudioDraft {
  return {
    slug: "",
    type: "wedding",
    theme: getDefaultThemeId("wedding"),
    title: "",
    is_active: true,
    expires_local: "",
    admin_note: "",
    content: createEmptyContent(),
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** UTC ISO instant → `YYYY-MM-DDTHH:mm` in Asia/Dhaka (for a `datetime-local` input). */
export function isoToDhakaLocal(iso: string | null): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const p = epochMsToDhakaParts(ms);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function draftFromInvitation(invitation: Invitation): StudioDraft {
  return {
    slug: invitation.slug,
    type: invitation.type,
    theme: invitation.theme,
    title: invitation.title,
    is_active: invitation.is_active,
    expires_local: isoToDhakaLocal(invitation.expires_at),
    admin_note: invitation.admin_note,
    content: invitation.content,
  };
}

/* ------------------------------------------------------------------ *
 * Automatic slug & title
 * ------------------------------------------------------------------ */

/** Honorifics that make poor slugs ("md-rony" → "rony"). Compared after slugify. */
const NAME_PREFIXES = new Set([
  "md",
  "mohammad",
  "mohammed",
  "muhammad",
  "mohammod",
  "muhammod",
  "mst",
  "most",
  "mosammat",
  "mosammot",
  "moh",
  "mo",
  "sk",
  "sheikh",
  "shaikh",
  "shekh",
  "syed",
  "soiyod",
  "sayed",
  "dr",
  "da",
  "mr",
  "mrs",
  "ms",
  "miss",
]);

/** First meaningful word of a name, as a slug part: "Md. Rony Ahmed" → "rony". */
function slugName(nameEn: string, nameBn: string): string {
  const source = nameEn.trim() || nameBn.trim();
  const words = slugify(source).split("-").filter(Boolean);
  return words.find((word) => !NAME_PREFIXES.has(word)) ?? words[0] ?? "";
}

function englishOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** Link suggestion from the names: `rony-sadia`, `arian-5th`, `happy-bday-tania`. */
export function suggestSlug(draft: Pick<StudioDraft, "type" | "content">): string {
  const { content } = draft;
  let parts: string[];
  if (draft.type === "wedding") {
    const { groom, bride } = content.wedding;
    parts = [slugName(groom.name_en, groom.name_bn), slugName(bride.name_en, bride.name_bn)];
  } else if (draft.type === "birthday_invite") {
    const { birthday } = content;
    const name = slugName(birthday.honoree_name_en, birthday.honoree_name_bn);
    const age = birthday.age !== null && birthday.age > 0 ? englishOrdinal(birthday.age) : "birthday";
    parts = name ? [name, age] : [];
  } else {
    const name = slugName(content.wish.recipient_name_en, content.wish.recipient_name_bn);
    parts = name ? ["happy-bday", name] : [];
  }
  return slugify(parts.filter(Boolean).join("-"));
}

/** Internal title suggestion: "রনি ও সাদিয়া — বিয়ে". */
export function suggestTitle(draft: Pick<StudioDraft, "type" | "content">): string {
  const name = getDisplayName({ type: draft.type, title: "", content: draft.content });
  return name ? `${name} — ${TYPE_LABELS[draft.type].short_bn}` : "";
}

/** The draft with automatic fields filled in — what is previewed, validated and saved. */
export function resolveDraft(draft: StudioDraft, auto: AutoFlags): StudioDraft {
  if (!auto.slug && !auto.title) return draft;
  return {
    ...draft,
    slug: auto.slug ? suggestSlug(draft) : draft.slug,
    title: auto.title ? suggestTitle(draft) : draft.title,
  };
}

export function toInvitationInput(draft: StudioDraft): InvitationInput {
  const { expires_local, ...rest } = draft;
  return { ...rest, expires_at: expires_local.trim() || null };
}

/** Stable string used to detect unsaved changes. */
export function serializeDraft(draft: StudioDraft): string {
  return JSON.stringify(draft);
}

/* ------------------------------------------------------------------ *
 * Type switching
 * ------------------------------------------------------------------ */

/**
 * Switch the event type. Content is never discarded: each type keeps its own
 * sub-object, so switching back restores what was typed. The theme moves to
 * the new type's default unless it already belongs to that type.
 */
export function switchDraftType(draft: StudioDraft, type: InvitationType): StudioDraft {
  if (draft.type === type) return draft;
  return {
    ...draft,
    type,
    theme: isThemeForType(draft.theme, type) ? draft.theme : getDefaultThemeId(type),
  };
}

/* ------------------------------------------------------------------ *
 * Preview payload
 * ------------------------------------------------------------------ */

const PREVIEW_ID = "studio-preview";
const PREVIEW_TIMESTAMP = "2026-01-01T00:00:00.000Z";

/** A public-shaped invitation for the live preview (no admin note). */
export function buildPreviewInvitation(
  draft: StudioDraft,
  saved: StudioSaved | null,
): PublicInvitation {
  return {
    id: saved?.id ?? PREVIEW_ID,
    slug: draft.slug || saved?.slug || "preview",
    type: draft.type,
    theme: draft.theme,
    title: draft.title,
    is_active: true,
    expires_at: null,
    is_demo: saved?.is_demo ?? false,
    content: draft.content,
    created_at: saved?.created_at ?? PREVIEW_TIMESTAMP,
    updated_at: saved?.updated_at ?? PREVIEW_TIMESTAMP,
  };
}

/* ------------------------------------------------------------------ *
 * Sections & error routing
 * ------------------------------------------------------------------ */

export type SectionId =
  | "basics"
  | "people"
  | "story"
  | "voice"
  | "copy"
  | "events"
  | "gallery"
  | "guests";

/** Dotted path prefixes owned by each section (the first matching section wins). */
const SECTION_PATHS: Record<InvitationType, ReadonlyArray<[SectionId, readonly string[]]>> = {
  wedding: [
    ["basics", ["title", "slug", "is_active", "expires_at", "admin_note", "type", "theme", "_form"]],
    ["people", ["content.wedding.tradition", "content.wedding.groom", "content.wedding.bride"]],
    ["story", ["content.wedding.story_title", "content.wedding.story"]],
    ["copy", ["content.cover", "content.message", "content.hosts_line", "content.meta_title"]],
    ["events", ["content.events"]],
    ["gallery", ["content.gallery"]],
    ["guests", ["content.music", "content.rsvp", "content.wishes", "content.contact"]],
  ],
  birthday_invite: [
    ["basics", ["title", "slug", "is_active", "expires_at", "admin_note", "type", "theme", "_form"]],
    [
      "people",
      [
        "content.birthday.honoree_name_bn",
        "content.birthday.honoree_name_en",
        "content.birthday.age",
      ],
    ],
    ["story", ["content.birthday.highlights"]],
    ["copy", ["content.cover", "content.message", "content.hosts_line", "content.meta_title"]],
    ["events", ["content.events"]],
    ["gallery", ["content.gallery"]],
    ["guests", ["content.music", "content.rsvp", "content.wishes", "content.contact"]],
  ],
  birthday_wish: [
    ["basics", ["title", "slug", "is_active", "expires_at", "admin_note", "type", "theme", "_form"]],
    [
      "people",
      [
        "content.wish.recipient",
        "content.wish.sender",
        "content.wish.relation",
        "content.wish.birthday_date",
        "content.wish.formal_address",
      ],
    ],
    [
      "story",
      [
        "content.wish.letter",
        "content.wish.surprise",
        "content.wish.candle",
        "content.wish.signature_closing",
        "content.wish.hide_letter_signature",
      ],
    ],
    ["voice", ["content.wish.voice"]],
    ["copy", ["content.cover", "content.message", "content.hosts_line", "content.meta_title"]],
    ["gallery", ["content.gallery"]],
    ["guests", ["content.music", "content.wishes", "content.contact", "content.rsvp"]],
  ],
};

/** The section that shows the field at `path` for this type, or `null` when it is hidden. */
export function sectionForPath(type: InvitationType, path: string): SectionId | null {
  for (const [section, prefixes] of SECTION_PATHS[type]) {
    if (prefixes.some((prefix) => path === prefix || path.startsWith(prefix))) {
      return section;
    }
  }
  return null;
}

export function sectionsWithErrors(
  type: InvitationType,
  errors: Record<string, string>,
): Set<SectionId> {
  const sections = new Set<SectionId>();
  for (const path of Object.keys(errors)) {
    const section = sectionForPath(type, path);
    if (section) sections.add(section);
  }
  return sections;
}

/** Sections shown for a type, in page order. */
export function visibleSections(type: InvitationType): SectionId[] {
  return SECTION_PATHS[type]
    .map(([section]) => section)
    .filter((section) => section !== "events" || hasEvents(type));
}

/** Update helper for the nested content object. */
export type ContentUpdater = (update: (content: InvitationContent) => InvitationContent) => void;
