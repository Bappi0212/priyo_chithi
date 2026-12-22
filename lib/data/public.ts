import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS, DEFAULT_SETTINGS, DEMO_SLUGS, LIMITS } from "../constants";
import { getAvailability, toPublicInvitation, withEvergreenDemoDates } from "../invitation";
import { isValidSlug } from "../slug";
import { isStorageUnavailableError } from "../server/errors";
import { getRepository } from "../storage";
import type {
  GuestWish,
  InvitationAvailability,
  PublicBrand,
  PublicInvitation,
  SiteSettings,
} from "../types";

/**
 * Cached readers for public pages (Cache Components, `"use cache"`).
 *
 * Failure policy: when storage is unreachable (`StorageUnavailableError`) these
 * readers do NOT throw — a thrown error would crash the page (or the build's
 * prerender) over something visitors cannot fix. They return the safest
 * fallback (`null` / `[]` / `DEFAULT_SETTINGS`) and shorten the cache lifetime
 * to seconds, which also keeps the fallback out of the prerendered shell and
 * lets the real data take over as soon as storage recovers. Any other error is
 * a bug and is rethrown so it surfaces in logs instead of being cached.
 */

export interface PublicInvitationView {
  invitation: PublicInvitation;
  availability: InvitationAvailability;
  wishes: GuestWish[];
  brand: PublicBrand;
}

const HOUR_SECONDS = 60 * 60;

export function toPublicBrand(settings: SiteSettings): PublicBrand {
  return {
    whatsapp_number: settings.whatsapp_number,
    facebook_url: settings.facebook_url,
    domain: settings.domain,
  };
}

/* ------------------------------------------------------------------ *
 * Settings
 * ------------------------------------------------------------------ */

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(CACHE_TAGS.settings);

  let settings: SiteSettings;
  try {
    settings = await getRepository().getSettings();
  } catch (error) {
    if (!isStorageUnavailableError(error)) throw error;
    console.warn("[data/public] settings unavailable, using defaults:", error.message);
    cacheLife("seconds");
    return DEFAULT_SETTINGS;
  }
  cacheLife("days");
  return settings;
}

export async function getPublicBrand(): Promise<PublicBrand> {
  "use cache";
  cacheTag(CACHE_TAGS.settings);
  cacheLife("days");
  return toPublicBrand(await getSiteSettings());
}

/* ------------------------------------------------------------------ *
 * One invitation page
 * ------------------------------------------------------------------ */

/**
 * Everything `/{slug}` needs, or `null` for an unknown / invalid / reserved slug.
 * Paused and expired links are returned (with their availability) so the page
 * can show the branded "unavailable" screen; their wishes are withheld.
 */
export async function getPublicInvitationView(
  slug: string,
): Promise<PublicInvitationView | null> {
  "use cache";
  cacheTag(CACHE_TAGS.invitation(slug), CACHE_TAGS.wishes(slug), CACHE_TAGS.settings);

  if (!isValidSlug(slug)) {
    cacheLife("hours");
    return null;
  }

  try {
    const repository = getRepository();
    const [stored, settings] = await Promise.all([
      repository.getInvitationBySlug(slug),
      getSiteSettings(),
    ]);
    if (!stored) {
      cacheLife("hours");
      return null;
    }

    const nowMs = Date.now();
    const invitation = withEvergreenDemoDates(toPublicInvitation(stored), nowMs);
    const availability = getAvailability(invitation, nowMs);
    const wishes =
      availability === "live" && invitation.content.wishes_enabled
        ? await repository.listWishes(stored.id, { limit: LIMITS.publicWishes })
        : [];

    // Re-render shortly after a link would expire so the page flips on its own.
    const expiresMs = invitation.expires_at ? Date.parse(invitation.expires_at) : NaN;
    const untilExpirySeconds = Math.ceil((expiresMs - nowMs) / 1000);
    if (Number.isFinite(untilExpirySeconds) && untilExpirySeconds > 0 && untilExpirySeconds < HOUR_SECONDS) {
      cacheLife({
        stale: 60,
        revalidate: Math.max(60, untilExpirySeconds + 1),
        expire: 24 * HOUR_SECONDS,
      });
    } else {
      cacheLife("hours");
    }

    return { invitation, availability, wishes, brand: toPublicBrand(settings) };
  } catch (error) {
    if (!isStorageUnavailableError(error)) throw error;
    console.warn(`[data/public] invitation "${slug}" unavailable:`, error.message);
    cacheLife("seconds");
    return null;
  }
}

/* ------------------------------------------------------------------ *
 * Wish wall polling
 * ------------------------------------------------------------------ */

export interface PublicWishFeed {
  /** Lets the caller re-check availability against the current time. */
  invitation: Pick<PublicInvitation, "is_active" | "expires_at">;
  wishes: GuestWish[];
}

/** Bounds how stale a poll can be on a server instance that missed a revalidation. */
const WISH_FEED_LIFE = { revalidate: 15, expire: 60 } as const;

/**
 * The wish wall's polling feed (GET /api/wishes), or `null` when the page is
 * unknown, not live, or has wishes switched off.
 *
 * Kept apart from `getPublicInvitationView` (cached for hours) on purpose:
 * `revalidateTag` after a new wish only reaches the server instance that
 * handled it unless the host coordinates cache tags, so this short lifetime
 * caps how far behind another instance can fall (about a minute), while all
 * polling tabs on one instance still share one storage read per 15 seconds.
 */
export async function getPublicWishFeed(slug: string): Promise<PublicWishFeed | null> {
  "use cache";
  cacheTag(CACHE_TAGS.invitation(slug), CACHE_TAGS.wishes(slug));

  if (!isValidSlug(slug)) {
    cacheLife("hours");
    return null;
  }

  try {
    const repository = getRepository();
    const stored = await repository.getInvitationBySlug(slug);
    const open =
      stored !== null &&
      stored.content.wishes_enabled &&
      getAvailability(stored, Date.now()) === "live";
    const wishes = open
      ? await repository.listWishes(stored.id, { limit: LIMITS.publicWishes })
      : [];
    cacheLife(WISH_FEED_LIFE);
    return open
      ? { invitation: { is_active: stored.is_active, expires_at: stored.expires_at }, wishes }
      : null;
  } catch (error) {
    if (!isStorageUnavailableError(error)) throw error;
    console.warn(`[data/public] wishes for "${slug}" unavailable:`, error.message);
    cacheLife("seconds");
    return null;
  }
}

/* ------------------------------------------------------------------ *
 * Landing page showcase
 * ------------------------------------------------------------------ */

const SHOWCASE_SLUGS = [
  DEMO_SLUGS.wedding,
  DEMO_SLUGS.birthday_invite,
  DEMO_SLUGS.birthday_wish,
] as const;

/** The live demo invitations, in the order wedding → birthday invite → birthday wish. */
export async function getShowcaseInvitations(): Promise<PublicInvitation[]> {
  "use cache";
  cacheTag(CACHE_TAGS.invitations, ...SHOWCASE_SLUGS.map(CACHE_TAGS.invitation));

  try {
    const repository = getRepository();
    const stored = await Promise.all(
      SHOWCASE_SLUGS.map((slug) => repository.getInvitationBySlug(slug)),
    );
    const nowMs = Date.now();
    const showcase = stored
      .filter((invitation) => invitation !== null)
      .map((invitation) => withEvergreenDemoDates(toPublicInvitation(invitation), nowMs))
      .filter((invitation) => getAvailability(invitation, nowMs) === "live");
    cacheLife("hours");
    return showcase;
  } catch (error) {
    if (!isStorageUnavailableError(error)) throw error;
    console.warn("[data/public] showcase unavailable:", error.message);
    cacheLife("seconds");
    return [];
  }
}
