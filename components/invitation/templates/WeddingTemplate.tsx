"use client";

import { useId } from "react";
import {
  CreditFooter,
  EventSchedule,
  PhotoGallery,
  ShareBlock,
  WishWall,
} from "@/components/invitation/sections";
import {
  WeddingCountdownBand,
  WeddingFamilies,
  WeddingHero,
  WeddingLetter,
  WeddingStory,
} from "@/components/invitation/wedding";
import { bnGenitive } from "@/lib/bn";
import { getDisplayName } from "@/lib/invitation";
import { cn } from "@/lib/utils";
import { SECTION_PAD } from "@/components/invitation/wedding/shared";
import type { InvitationTemplateProps } from "../types";

/** Where the hero's scroll cue leads: the start of the page body. */
const BODY_ID = "wedding-details";

/**
 * Wedding invitation page — a hand-finished Bangladeshi wedding card:
 * blessing and couple on a jewel-toned cover, the sealed invitation letter,
 * both families, the countdown, the celebrations, the couple's story, the
 * album, wishes and RSVP, then sharing. Every block steps aside when its
 * content is still empty, so a half-filled studio form always looks composed.
 */
export default function WeddingTemplate({
  invitation,
  theme,
  wishes,
  brand,
  mode,
  opened,
  pageUrl,
}: InvitationTemplateProps) {
  const heroHeadingId = useId();
  const { content } = invitation;
  const name = getDisplayName(invitation);
  const galleryPrefix = name ? `${bnGenitive(name)} স্মৃতি` : "স্মৃতির অ্যালবাম";

  return (
    <div className="relative overflow-x-clip bg-inv-base">
      <WeddingHero
        invitation={invitation}
        theme={theme}
        opened={opened}
        headingId={heroHeadingId}
        scrollTargetId={BODY_ID}
      />

      <div id={BODY_ID} className="scroll-mt-4">
        <WeddingLetter invitation={invitation} theme={theme} />
        <WeddingFamilies invitation={invitation} theme={theme} />
        <WeddingCountdownBand invitation={invitation} theme={theme} />

        {content.events.length > 0 ? (
          <div className={cn("bg-inv-base", SECTION_PAD)}>
            <EventSchedule
              invitation={invitation}
              mode={mode}
              pageUrl={pageUrl}
              eyebrow="The Celebrations"
              title="অনুষ্ঠানসূচি"
            />
          </div>
        ) : null}

        <WeddingStory invitation={invitation} theme={theme} />

        {content.gallery.length > 0 ? (
          <div className={cn("bg-inv-base", SECTION_PAD)}>
            <div className="mx-auto max-w-5xl">
              <PhotoGallery
                images={content.gallery}
                variant="masonry"
                eyebrow="Moments"
                title={content.gallery_title.trim() || "স্মৃতির অ্যালবাম"}
                altPrefix={galleryPrefix}
                tone={theme.tone}
                ornament={theme.ornament}
              />
            </div>
          </div>
        ) : null}

        {content.wishes_enabled ? (
          <div className={cn("relative bg-inv-base-2", SECTION_PAD)}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-paper opacity-60" />
            <WishWall invitation={invitation} initialWishes={wishes} mode={mode} className="relative" />
          </div>
        ) : null}

        <div className="bg-inv-base px-4 pt-20 sm:px-6 sm:pt-24">
          <ShareBlock invitation={invitation} pageUrl={pageUrl} />
          <CreditFooter brand={brand} pageUrl={pageUrl} mode={mode} tone={theme.tone} />
        </div>
      </div>
    </div>
  );
}
