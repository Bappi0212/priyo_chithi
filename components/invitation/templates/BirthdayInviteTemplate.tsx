"use client";

import {
  BirthdayHero,
  CountdownBand,
  InvitationNote,
  PartyHighlights,
} from "@/components/invitation/birthday";
import {
  CreditFooter,
  EventSchedule,
  PhotoGallery,
  ShareBlock,
  WishWall,
} from "@/components/invitation/sections";
import { bnGenitive } from "@/lib/bn";
import { getCountdownTargetMs, getDisplayName } from "@/lib/invitation";
import type { PublicInvitation } from "@/lib/types";
import { cn, splitParagraphs } from "@/lib/utils";
import type { InvitationTemplateProps } from "../types";

type Ground = "base" | "base-2";
type SectionKey = "note" | "countdown" | "details" | "highlights" | "gallery" | "wishes" | "share";

const GROUND_CLASS: Record<Ground, string> = {
  base: "bg-inv-base",
  "base-2": "bg-inv-base-2",
};

const BAND = "relative px-5 py-20 sm:px-8 sm:py-24";

function visibleSections(invitation: PublicInvitation, targetMs: number | null): SectionKey[] {
  const { content } = invitation;
  const keys: SectionKey[] = [];
  if (splitParagraphs(content.message).length > 0 || content.hosts_line.trim()) keys.push("note");
  if (targetMs !== null) keys.push("countdown");
  if (content.events.length > 0) keys.push("details");
  if (content.birthday.highlights.some((item) => item.title.trim() || item.description.trim())) {
    keys.push("highlights");
  }
  if (content.gallery.length > 0) keys.push("gallery");
  if (content.wishes_enabled) keys.push("wishes");
  keys.push("share");
  return keys;
}

/**
 * Alternates the page grounds over whichever sections are present. The
 * note continues the hero's ground (it reads as part of the opening scene);
 * the countdown is its own band, after which the rhythm restarts on base.
 */
function assignGrounds(keys: SectionKey[]): Partial<Record<SectionKey, Ground>> {
  const grounds: Partial<Record<SectionKey, Ground>> = {};
  let previous: Ground = "base";
  for (const key of keys) {
    if (key === "note") {
      grounds.note = "base";
      previous = "base";
    } else if (key === "countdown") {
      // Records the ground the countdown's awning hangs from.
      grounds.countdown = previous;
      previous = "base-2";
    } else {
      const ground: Ground = previous === "base" ? "base-2" : "base";
      grounds[key] = ground;
      previous = ground;
    }
  }
  return grounds;
}

/**
 * Birthday invitation page: a joyful hero with the honoree's portrait and
 * age rosette, the invitation note, a countdown, party details, the fun
 * programme, the gallery, wishes / RSVP, sharing and the credit footer.
 */
export default function BirthdayInviteTemplate({
  invitation,
  theme,
  wishes,
  brand,
  mode,
  opened,
  pageUrl,
}: InvitationTemplateProps) {
  const { content } = invitation;
  const name = getDisplayName(invitation);
  const targetMs = getCountdownTargetMs(invitation);
  const grounds = assignGrounds(visibleSections(invitation, targetMs));
  const ground = (key: SectionKey) => GROUND_CLASS[grounds[key] ?? "base"];

  return (
    <div className="relative overflow-x-clip bg-inv-base">
      <BirthdayHero invitation={invitation} theme={theme} opened={opened} />

      {grounds.note ? (
        <div className={cn(BAND, "pt-10 sm:pt-12", ground("note"))}>
          <InvitationNote
            message={content.message}
            hostsLine={content.hosts_line}
            name={name}
            theme={theme}
          />
        </div>
      ) : null}

      <CountdownBand targetMs={targetMs} theme={theme} edge={grounds.countdown ?? "base"} />

      {grounds.details ? (
        <div className={cn(BAND, ground("details"))}>
          <EventSchedule
            invitation={invitation}
            mode={mode}
            pageUrl={pageUrl}
            eyebrow="Party Details"
            title="পার্টির ঠিকানা ও সময়"
          />
        </div>
      ) : null}

      {grounds.highlights ? (
        <div className={cn(BAND, ground("highlights"))}>
          <PartyHighlights highlights={content.birthday.highlights} theme={theme} />
        </div>
      ) : null}

      {grounds.gallery ? (
        <div className={cn(BAND, ground("gallery"))}>
          <PhotoGallery
            images={content.gallery}
            variant="grid"
            eyebrow="Moments"
            title={content.gallery_title.trim() || "আনন্দের মুহূর্তগুলো"}
            altPrefix={name ? `${bnGenitive(name)} ছবি` : "জন্মদিনের ছবি"}
            tone={theme.tone}
            ornament={theme.ornament}
            className="mx-auto max-w-5xl"
          />
        </div>
      ) : null}

      {grounds.wishes ? (
        <div className={cn(BAND, ground("wishes"))}>
          <WishWall invitation={invitation} initialWishes={wishes} mode={mode} />
        </div>
      ) : null}

      <div className={cn("relative px-5 pt-20 sm:px-8 sm:pt-24", ground("share"))}>
        <ShareBlock invitation={invitation} pageUrl={pageUrl} />
        <CreditFooter brand={brand} pageUrl={pageUrl} mode={mode} tone={theme.tone} />
      </div>
    </div>
  );
}
