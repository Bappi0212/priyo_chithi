import "server-only";

import { randomBytes, randomUUID } from "node:crypto";

import { DEFAULT_SETTINGS } from "../constants";
import { DEMO_INVITATIONS, DEMO_WISHES } from "../seed/demo-content";
import {
  normalizeContent,
  normalizeInvitation,
  normalizeWish,
} from "../invitation";
import {
  PACKAGE_IDS,
  type GuestWish,
  type GuestWishInput,
  type Invitation,
  type InvitationInput,
  type PackageId,
  type SiteSettings,
  type SiteSettingsPatch,
} from "../types";
import type { UploadInput } from "./types";

/**
 * Helpers shared by the local and the Supabase adapter, so both behave
 * identically (same normalisation, same ids, same upload paths).
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/* ------------------------------------------------------------------ *
 * Demo seed
 * ------------------------------------------------------------------ */

/** Fresh copies of the three showcase invitations (callers may mutate them). */
export function getSeedInvitations(): Invitation[] {
  return structuredClone(DEMO_INVITATIONS)
    .map((invitation) => normalizeInvitation(invitation))
    .filter((invitation): invitation is Invitation => invitation !== null);
}

/** Fresh copies of the sample wishes, restricted to invitations that exist. */
export function getSeedWishes(invitationIds?: ReadonlySet<string>): GuestWish[] {
  return structuredClone(DEMO_WISHES)
    .map((wish) => normalizeWish(wish))
    .filter(
      (wish): wish is GuestWish =>
        wish !== null && (!invitationIds || invitationIds.has(wish.invitation_id)),
    );
}

/* ------------------------------------------------------------------ *
 * Settings
 * ------------------------------------------------------------------ */

function text(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function price(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : fallback;
}

/** Complete an arbitrary stored value into `SiteSettings`, every price key included. */
export function normalizeSettings(value: unknown): SiteSettings {
  const raw = isRecord(value) ? value : {};
  const rawPrices = isRecord(raw.prices) ? raw.prices : {};
  const prices = {} as Record<PackageId, number>;
  for (const id of PACKAGE_IDS) {
    prices[id] = price(rawPrices[id], DEFAULT_SETTINGS.prices[id]);
  }
  return {
    whatsapp_number: text(raw.whatsapp_number, DEFAULT_SETTINGS.whatsapp_number),
    facebook_url: text(raw.facebook_url, DEFAULT_SETTINGS.facebook_url),
    domain: text(raw.domain, DEFAULT_SETTINGS.domain),
    prices,
    updated_at: text(raw.updated_at, DEFAULT_SETTINGS.updated_at),
  };
}

/** Apply an admin patch (prices merge key by key) and stamp `updated_at`. */
export function applySettingsPatch(
  current: SiteSettings,
  patch: SiteSettingsPatch,
  now: string,
): SiteSettings {
  return normalizeSettings({
    ...current,
    ...stripUndefined(patch),
    prices: { ...current.prices, ...(patch.prices ?? {}) },
    updated_at: now,
  });
}

/* ------------------------------------------------------------------ *
 * Row builders
 * ------------------------------------------------------------------ */

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as Partial<T>;
}

/** Build the stored invitation for `createInvitation` (new id, timestamps, not a demo). */
export function buildInvitation(input: InvitationInput, now: string): Invitation {
  const invitation = normalizeInvitation({
    ...input,
    id: randomUUID(),
    is_demo: false,
    content: normalizeContent(input.content),
    created_at: now,
    updated_at: now,
  });
  if (!invitation) {
    throw new Error("An invitation needs a non-empty slug.");
  }
  return invitation;
}

/**
 * Shallow-merge `patch` over `existing`. `content`, when present, replaces the
 * whole content after normalisation. Type/theme are re-validated together.
 */
export function mergeInvitation(
  existing: Invitation,
  patch: Partial<InvitationInput>,
  now: string,
): Invitation {
  const defined = stripUndefined(patch);
  const merged = normalizeInvitation({
    ...existing,
    ...defined,
    content: defined.content
      ? normalizeContent(defined.content)
      : existing.content,
    updated_at: now,
  });
  if (!merged) {
    throw new Error("An invitation needs a non-empty slug.");
  }
  return merged;
}

export function buildWish(input: GuestWishInput, now: string): GuestWish {
  const wish = normalizeWish({ ...input, id: randomUUID(), created_at: now });
  if (!wish) {
    throw new Error("A wish needs an invitation id.");
  }
  return wish;
}

export const MISSING_INVITATION_MESSAGE =
  "Cannot save a wish for an invitation that does not exist.";

/* ------------------------------------------------------------------ *
 * Image paths
 * ------------------------------------------------------------------ */

/** `<yyyy>/<mm>/<random>.<ext>` (UTC), shared by local disk and Supabase Storage. */
export function buildImagePath(
  extension: UploadInput["extension"],
  now: Date,
): string {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}/${month}/${randomBytes(12).toString("hex")}.${extension}`;
}
