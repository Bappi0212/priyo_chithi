import "server-only";

import { revalidateTag } from "next/cache";
import { CACHE_TAGS, LIMITS } from "../constants";
import { getAvailability, hasEvents } from "../invitation";
import { getRepository } from "../storage";
import { resolveTheme, isThemeForType } from "../themes";
import type {
  GuestWish,
  Invitation,
  InvitationInput,
  InvitationPatch,
  SiteSettings,
  SiteSettingsPatch,
} from "../types";
import type { WishSubmission } from "../validation";

/**
 * Every write, plus the cache invalidation that goes with it.
 * Admin writes expire tags immediately (`{ expire: 0 }`); guest wishes use
 * stale-while-revalidate so a burst of RSVPs does not stampede the database.
 */

/** A business rule failed; `fields` maps dotted paths to admin-facing messages. */
export class InvitationRuleError extends Error {
  readonly fields: Record<string, string>;
  constructor(fields: Record<string, string>) {
    super(Object.values(fields)[0] ?? "Invalid invitation");
    this.name = "InvitationRuleError";
    this.fields = fields;
  }
}

const DUPLICATE_WINDOW_MS = 60_000;

function expireNow(tag: string): void {
  revalidateTag(tag, { expire: 0 });
}

/** Tags of one invitation's public page: its content and its wish wall. */
function expireInvitationPage(slug: string): void {
  expireNow(CACHE_TAGS.invitation(slug));
  expireNow(CACHE_TAGS.wishes(slug));
}

/* ------------------------------------------------------------------ *
 * Invitations
 * ------------------------------------------------------------------ */

/** Every string in an invitation's content (image URLs among them). */
function collectStrings(value: unknown, out: Set<string>): Set<string> {
  if (typeof value === "string") {
    out.add(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
  } else if (value !== null && typeof value === "object") {
    for (const item of Object.values(value)) collectStrings(item, out);
  }
  return out;
}

/**
 * Remove uploaded images that `before` used and no invitation uses any more
 * (a later duplicate may share them). The adapter ignores strings that are
 * not its own uploads. Call it after the write has committed and the caches
 * have been expired: it never throws, because a failure here only leaves a
 * file behind and must not turn a successful save or delete into an error.
 */
async function removeUnusedImages(before: Invitation, after: Invitation | null): Promise<void> {
  try {
    const repository = getRepository();
    const candidates = collectStrings(before.content, new Set());
    if (after) for (const kept of collectStrings(after.content, new Set())) candidates.delete(kept);
    if (candidates.size === 0) return;
    const others = await repository.listInvitations();
    const inUse = new Set<string>();
    for (const invitation of others) collectStrings(invitation.content, inUse);
    await repository.deleteImages([...candidates].filter((value) => !inUse.has(value)));
  } catch (error) {
    console.warn(
      "[mutations] unused image cleanup skipped:",
      error instanceof Error ? error.message : error,
    );
  }
}

export async function createInvitation(input: InvitationInput): Promise<Invitation> {
  if (!isThemeForType(input.theme, input.type)) {
    throw new InvitationRuleError({
      theme: "This theme does not belong to the selected invitation type",
    });
  }
  const repository = getRepository();
  const created = await repository.createInvitation(input);
  // A "not found" page for this slug may already be cached.
  expireInvitationPage(created.slug);
  if (created.is_demo) expireNow(CACHE_TAGS.invitations);
  return created;
}

/** Returns `null` when the invitation does not exist. */
export async function updateInvitation(
  id: string,
  patch: InvitationPatch,
): Promise<Invitation | null> {
  const repository = getRepository();
  const existing = await repository.getInvitationById(id);
  if (!existing) return null;

  if (Object.keys(patch).length === 0) return existing;

  const nextType = patch.type ?? existing.type;
  const effective: InvitationPatch = { ...patch };

  if (patch.theme !== undefined) {
    if (!isThemeForType(patch.theme, nextType)) {
      throw new InvitationRuleError({
        theme: "This theme does not belong to the selected invitation type",
      });
    }
  } else if (patch.type !== undefined && patch.type !== existing.type) {
    effective.theme = resolveTheme(existing.theme, nextType).id;
  }

  if (existing.is_demo && patch.slug !== undefined && patch.slug !== existing.slug) {
    throw new InvitationRuleError({
      slug: "Showcase invitations keep their link — the landing page depends on it",
    });
  }

  const updated = await repository.updateInvitation(id, effective);
  if (!updated) return null;

  expireInvitationPage(existing.slug);
  if (updated.slug !== existing.slug) expireInvitationPage(updated.slug);
  if (existing.is_demo || updated.is_demo) expireNow(CACHE_TAGS.invitations);
  if (patch.content !== undefined) await removeUnusedImages(existing, updated);
  return updated;
}

/** Returns `false` when the invitation does not exist. */
export async function deleteInvitation(id: string): Promise<boolean> {
  const deleted = await getRepository().deleteInvitation(id);
  if (!deleted) return false;
  expireInvitationPage(deleted.slug);
  if (deleted.is_demo) expireNow(CACHE_TAGS.invitations);
  await removeUnusedImages(deleted, null);
  return true;
}

/* ------------------------------------------------------------------ *
 * Guest wishes & RSVP
 * ------------------------------------------------------------------ */

export type SubmitWishResult =
  | { ok: true; wish: GuestWish }
  | { ok: false; reason: "not_found" | "closed" | "duplicate" | "empty" };

/**
 * Stores a guest wish after enforcing the page's own rules: the invitation
 * must be live with the wish wall switched on, RSVP answers are dropped when
 * the page has no RSVP, and an identical resend within a minute is a duplicate.
 */
export async function submitWish(
  submission: Pick<WishSubmission, "slug" | "name" | "attending" | "guest_count" | "message">,
): Promise<SubmitWishResult> {
  const repository = getRepository();
  const invitation = await repository.getInvitationBySlug(submission.slug);
  if (!invitation) return { ok: false, reason: "not_found" };

  const nowMs = Date.now();
  if (
    getAvailability(invitation, nowMs) !== "live" ||
    !invitation.content.wishes_enabled
  ) {
    return { ok: false, reason: "closed" };
  }

  const rsvpAvailable = invitation.content.rsvp_enabled && hasEvents(invitation.type);
  const attending = rsvpAvailable ? submission.attending : "unspecified";
  const guestCount =
    attending === "yes"
      ? Math.min(LIMITS.guestCountMax, Math.max(1, submission.guest_count))
      : 0;

  if (submission.message === "" && attending === "unspecified") {
    return { ok: false, reason: "empty" };
  }

  const recent = await repository.listWishes(invitation.id, { limit: 25 });
  const isDuplicate = recent.some(
    (wish) =>
      wish.name === submission.name &&
      wish.message === submission.message &&
      nowMs - Date.parse(wish.created_at) < DUPLICATE_WINDOW_MS,
  );
  if (isDuplicate) return { ok: false, reason: "duplicate" };

  const wish = await repository.createWish({
    invitation_id: invitation.id,
    name: submission.name,
    attending,
    guest_count: guestCount,
    message: submission.message,
  });
  revalidateTag(CACHE_TAGS.wishes(invitation.slug), "max");
  return { ok: true, wish };
}

/** Returns `false` when the wish does not exist. */
export async function deleteWish(wishId: string): Promise<boolean> {
  const repository = getRepository();
  const deleted = await repository.deleteWish(wishId);
  if (!deleted) return false;
  const invitation = await repository.getInvitationById(deleted.invitation_id);
  if (invitation) expireNow(CACHE_TAGS.wishes(invitation.slug));
  return true;
}

/* ------------------------------------------------------------------ *
 * Settings
 * ------------------------------------------------------------------ */

export async function updateSettings(patch: SiteSettingsPatch): Promise<SiteSettings> {
  const settings = await getRepository().updateSettings(patch);
  expireNow(CACHE_TAGS.settings);
  return settings;
}
