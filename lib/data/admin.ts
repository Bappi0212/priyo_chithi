import "server-only";

import { getAvailability } from "../invitation";
import { getRepository, EMPTY_WISH_STATS, type StorageMode } from "../storage";
import type {
  GuestWish,
  Invitation,
  InvitationSummary,
  SiteSettings,
  WishStats,
} from "../types";

/**
 * Admin readers. Never cached: callers render inside `<Suspense>` after
 * `requireAdminPage()` and always see the latest data. Storage errors
 * propagate; the admin loaders in components/admin catch them and show the
 * message (components/admin/storage-notice.tsx).
 */

export interface DashboardData {
  invitations: InvitationSummary[];
  totals: {
    links: number;
    active: number;
    weddings: number;
    birthdayInvites: number;
    birthdayWishes: number;
    wishes: number;
  };
  settings: SiteSettings;
  storageMode: StorageMode;
  /** Epoch ms the dashboard was assembled at — what "expired" is judged against. */
  nowMs: number;
}

export async function getDashboardData(): Promise<DashboardData> {
  const repository = getRepository();
  const [invitations, stats, settings] = await Promise.all([
    repository.listInvitations(),
    repository.getWishStats(),
    repository.getSettings(),
  ]);

  const nowMs = Date.now();
  const summaries: InvitationSummary[] = invitations.map((invitation) => ({
    ...invitation,
    stats: stats[invitation.id] ?? EMPTY_WISH_STATS,
  }));

  return {
    invitations: summaries,
    totals: {
      links: summaries.length,
      active: summaries.filter((item) => getAvailability(item, nowMs) === "live").length,
      weddings: summaries.filter((item) => item.type === "wedding").length,
      birthdayInvites: summaries.filter((item) => item.type === "birthday_invite").length,
      birthdayWishes: summaries.filter((item) => item.type === "birthday_wish").length,
      wishes: summaries.reduce((sum, item) => sum + item.stats.total, 0),
    },
    settings,
    storageMode: repository.mode,
    nowMs,
  };
}

export async function getInvitationForEdit(id: string): Promise<Invitation | null> {
  return getRepository().getInvitationById(id);
}

export function computeWishStats(wishes: readonly GuestWish[]): WishStats {
  const stats: WishStats = { ...EMPTY_WISH_STATS };
  for (const wish of wishes) {
    stats.total += 1;
    if (wish.attending === "yes") {
      stats.attending_yes += 1;
      stats.guests += wish.guest_count;
    } else if (wish.attending === "no") {
      stats.attending_no += 1;
    }
  }
  return stats;
}

export async function getWishesForAdmin(
  id: string,
): Promise<{ invitation: Invitation; wishes: GuestWish[]; stats: WishStats } | null> {
  const repository = getRepository();
  const invitation = await repository.getInvitationById(id);
  if (!invitation) return null;
  const wishes = await repository.listWishes(id);
  return { invitation, wishes, stats: computeWishStats(wishes) };
}

export async function getSettingsForAdmin(): Promise<SiteSettings> {
  return getRepository().getSettings();
}
