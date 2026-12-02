import type { ThemeDefinition } from "@/lib/themes";
import type { GuestWish, PublicBrand, PublicInvitation } from "@/lib/types";

/**
 * Contracts shared by the invitation experience shell, the section kit and
 * the three type-specific templates.
 */

/**
 * - `live`    — a real guest on the public page.
 * - `preview` — rendered inside the admin studio's phone frame from unsaved
 *               form state: never call the network, never persist anything,
 *               and treat a missing slug / missing images as normal.
 */
export type ExperienceMode = "live" | "preview";

export interface InvitationExperienceProps {
  invitation: PublicInvitation;
  /** Initial guest wishes, newest first. */
  wishes: GuestWish[];
  brand: PublicBrand;
  /** Defaults to `"live"`. */
  mode?: ExperienceMode;
  /** Start with the envelope already opened (studio preview convenience). */
  skipEnvelope?: boolean;
  /** Absolute public URL of this page for share links. Falls back to `window.location` on the client. */
  pageUrl?: string;
}

export interface InvitationTemplateProps {
  invitation: PublicInvitation;
  theme: ThemeDefinition;
  /** Initial guest wishes, newest first. */
  wishes: GuestWish[];
  brand: PublicBrand;
  mode: ExperienceMode;
  /**
   * `false` while the envelope is still closed, `true` from the moment the
   * guest opens it. Templates use it to start their hero entrance animation
   * (the page content is already rendered underneath the envelope).
   */
  opened: boolean;
  /** Absolute URL of the page for share links; `""` until it is known. */
  pageUrl: string;
}
