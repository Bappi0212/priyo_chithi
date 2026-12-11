import {
  createEmptyContent,
  getAvailability,
  getDisplayName,
  getDisplayNameEn,
} from "@/lib/invitation";
import { firstGrapheme } from "./text";
import type {
  Invitation,
  InvitationSummary,
  InvitationType,
  ThemeId,
  WishStats,
} from "@/lib/types";

/** Just enough of an invitation to build the Bengali delivery message. */
export type DeliverySource = Pick<Invitation, "type" | "title" | "content">;

/**
 * The lean, JSON-serialisable row the dashboard renders. Full invitation
 * content (galleries, stories, events) never crosses to the client.
 */
export interface DashboardInvitation {
  id: string;
  slug: string;
  type: InvitationType;
  theme: ThemeId;
  title: string;
  displayName: string;
  initial: string;
  isActive: boolean;
  /** ISO instant the link closes, or `null` when it never expires. */
  expiresAt: string | null;
  /** The closing time had already passed when the dashboard was loaded. */
  isExpired: boolean;
  isDemo: boolean;
  createdAt: string;
  coverUrl: string | null;
  stats: WishStats;
  delivery: DeliverySource;
  /** Lower-cased haystack for the search box. */
  searchText: string;
}

function toDeliverySource(invitation: Invitation): DeliverySource {
  const { content } = invitation;
  const lean = createEmptyContent();
  lean.wedding.tradition = content.wedding.tradition;
  lean.wedding.groom.name_bn = content.wedding.groom.name_bn;
  lean.wedding.bride.name_bn = content.wedding.bride.name_bn;
  lean.birthday.honoree_name_bn = content.birthday.honoree_name_bn;
  lean.birthday.age = content.birthday.age;
  lean.birthday.age_label = content.birthday.age_label;
  lean.wish.recipient_name_bn = content.wish.recipient_name_bn;
  return { type: invitation.type, title: invitation.title, content: lean };
}

export function toDashboardInvitation(
  summary: InvitationSummary,
  nowMs: number,
): DashboardInvitation {
  const displayName = getDisplayName(summary);
  return {
    id: summary.id,
    slug: summary.slug,
    type: summary.type,
    theme: summary.theme,
    title: summary.title,
    displayName,
    initial: firstGrapheme(displayName, "প"),
    isActive: summary.is_active,
    expiresAt: summary.expires_at,
    // Judged on expiry alone: the pause switch is a separate, manual state.
    isExpired:
      getAvailability({ is_active: true, expires_at: summary.expires_at }, nowMs) === "expired",
    isDemo: summary.is_demo,
    createdAt: summary.created_at,
    coverUrl: summary.content.cover?.url ?? null,
    stats: summary.stats,
    delivery: toDeliverySource(summary),
    searchText: [summary.title, summary.slug, displayName, getDisplayNameEn(summary)]
      .join(" ")
      .toLowerCase(),
  };
}
