import type {
  GuestWish,
  GuestWishInput,
  Invitation,
  InvitationInput,
  InvitationPatch,
  SiteSettings,
  SiteSettingsPatch,
  WishStats,
} from "../types";

/**
 * Storage contract.
 *
 * Two adapters implement it:
 * - `local`    — JSON file at `data/priyochithi-db.json` + images in
 *                `public/uploads/`. Used automatically when Supabase env vars
 *                are absent, so the app works end-to-end with zero setup.
 * - `supabase` — Postgres tables + the `invitations` Storage bucket. Used
 *                automatically when `NEXT_PUBLIC_SUPABASE_URL` and
 *                `SUPABASE_SERVICE_ROLE_KEY` are set.
 *
 * Rules for every adapter:
 * - Methods are async and never cache results themselves — caching is the
 *   job of `lib/data` (Cache Components `"use cache"` + tags).
 * - Returned objects are complete and plain JSON (run rows through
 *   `normalizeInvitation` / `normalizeWish` from `lib/invitation`).
 * - On first use each adapter seeds the three showcase invitations (and
 *   their sample wishes) if they do not exist yet.
 * - Adapters are server-only. Never import them from a Client Component.
 */

export type StorageMode = "local" | "supabase";

/** File types the adapters store: images, and voiceover audio kept byte for byte. */
export type UploadContentType =
  | "image/webp"
  | "image/jpeg"
  | "image/png"
  | "audio/mpeg"
  | "audio/mp4"
  | "audio/wav";
export type UploadExtension = "webp" | "jpg" | "png" | "mp3" | "m4a" | "wav";

/** Every extension `uploadFile` can produce; `deleteImages` only removes names that end in one. */
export const UPLOAD_EXTENSIONS: readonly UploadExtension[] = [
  "webp",
  "jpg",
  "png",
  "mp3",
  "m4a",
  "wav",
];

/** `true` when `name` ends in an extension this storage layer writes. */
export function hasUploadExtension(name: string): boolean {
  const dot = name.lastIndexOf(".");
  if (dot < 1) return false;
  return (UPLOAD_EXTENSIONS as readonly string[]).includes(name.slice(dot + 1));
}

export interface UploadInput {
  /** Final bytes (already validated by the upload handler): a normalised image, or an audio file as sent. */
  bytes: Uint8Array;
  contentType: UploadContentType;
  extension: UploadExtension;
}

/** Result of storing an upload (an image or an audio recording). */
export interface StoredImage {
  /** URL to render: site-relative (`/uploads/…`) in local mode, absolute in Supabase mode. */
  url: string;
  /** Adapter-specific object path, useful for logging or later cleanup. */
  path: string;
}

export interface Repository {
  readonly mode: StorageMode;

  /* ---- Invitations ---- */

  /** Every invitation, newest first. */
  listInvitations(): Promise<Invitation[]>;
  getInvitationById(id: string): Promise<Invitation | null>;
  getInvitationBySlug(slug: string): Promise<Invitation | null>;
  /** `true` when another invitation (other than `exceptId`) already uses the slug. */
  isSlugTaken(slug: string, exceptId?: string): Promise<boolean>;
  /** @throws {SlugTakenError} when the slug is already used. */
  createInvitation(input: InvitationInput): Promise<Invitation>;
  /**
   * Shallow-merges `patch` into the invitation and bumps `updated_at`.
   * Returns `null` when the id does not exist.
   * @throws {SlugTakenError} when changing to a slug that is already used.
   */
  updateInvitation(id: string, patch: InvitationPatch): Promise<Invitation | null>;
  /** Deletes the invitation and all of its wishes. Returns the deleted row, or `null`. */
  deleteInvitation(id: string): Promise<Invitation | null>;

  /* ---- Guest wishes & RSVP ---- */

  /** Wishes for one invitation, newest first. `limit` caps the result. */
  listWishes(invitationId: string, options?: { limit?: number }): Promise<GuestWish[]>;
  /** Aggregates for every invitation that has at least one wish, keyed by invitation id. */
  getWishStats(): Promise<Record<string, WishStats>>;
  createWish(input: GuestWishInput): Promise<GuestWish>;
  /** Returns the deleted wish (so callers can invalidate the right page), or `null`. */
  deleteWish(id: string): Promise<GuestWish | null>;

  /* ---- Site settings ---- */

  /** Always resolves: missing values fall back to `DEFAULT_SETTINGS`. */
  getSettings(): Promise<SiteSettings>;
  updateSettings(patch: SiteSettingsPatch): Promise<SiteSettings>;

  /* ---- Uploaded files (images and audio) ---- */

  /** Stores an image or an audio recording under `<yyyy>/<mm>/<random>.<ext>`. */
  uploadFile(input: UploadInput): Promise<StoredImage>;
  /** Same as `uploadFile` (the original name, kept so existing callers keep working). */
  uploadImage(input: UploadInput): Promise<StoredImage>;
  /**
   * Best-effort removal of files (images and audio) this adapter stored, given
   * the URLs that `uploadFile` returned. URLs it did not store (demo art,
   * other hosts) are ignored. Never throws — a file left behind only costs space.
   */
  deleteImages(urls: readonly string[]): Promise<void>;
}

/** Thrown by `createInvitation` / `updateInvitation` on a duplicate slug. */
export class SlugTakenError extends Error {
  readonly slug: string;
  constructor(slug: string) {
    super(`The slug "${slug}" is already in use.`);
    this.name = "SlugTakenError";
    this.slug = slug;
  }
}

/**
 * Thrown when the storage backend cannot be reached or written to
 * (e.g. local mode on a read-only serverless filesystem, or Supabase
 * tables that have not been created yet). `message` is safe to show to an admin.
 */
export class StorageUnavailableError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "StorageUnavailableError";
  }
}

export const EMPTY_WISH_STATS: WishStats = {
  total: 0,
  attending_yes: 0,
  attending_no: 0,
  guests: 0,
};
