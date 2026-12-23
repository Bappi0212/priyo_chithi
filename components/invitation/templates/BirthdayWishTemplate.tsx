"use client";

import {
  CreditFooter,
  PhotoGallery,
  ShareBlock,
  WishWall,
} from "@/components/invitation/sections";
import { CandleSection, WishHero, WishLetter } from "@/components/invitation/wish";
import { bnGenitive } from "@/lib/bn";
import { getDisplayName, getDisplayNameEn } from "@/lib/invitation";
import { cn } from "@/lib/utils";
import type { InvitationTemplateProps } from "../types";

const GROUNDS = ["bg-inv-base-2", "bg-inv-base"] as const;

/**
 * Birthday wish letter: an intimate letter from one person to another —
 * the portrait hero, the letter on deckled paper, polaroid memories, the
 * candle-blowing surprise, friends' wishes, sharing and the credit.
 */
export default function BirthdayWishTemplate({
  invitation,
  theme,
  wishes,
  brand,
  mode,
  opened,
  pageUrl,
}: InvitationTemplateProps) {
  const { content } = invitation;
  const { wish } = content;
  const name = getDisplayName(invitation);
  const nameEn = getDisplayNameEn(invitation);
  const hasLetter = wish.letter_body.trim().length > 0;
  const hasGallery = content.gallery.length > 0;

  // After the hero (base fading into base-2), the visible sections alternate grounds.
  let next = 0;
  const ground = () => GROUNDS[next++ % GROUNDS.length];
  const letterGround = hasLetter ? ground() : "";
  const galleryGround = hasGallery ? ground() : "";
  const candleGround = ground();
  const wishesGround = content.wishes_enabled ? ground() : "";
  const closingGround = ground();

  return (
    <div className="relative overflow-x-clip bg-inv-base">
      <WishHero
        name={name}
        nameEn={nameEn}
        fullName={wish.recipient_full_name}
        cover={content.cover}
        relationLine={wish.relation_line}
        message={content.message}
        birthdayDate={wish.birthday_date}
        senderName={wish.sender_name}
        signatureClosing={wish.signature_closing}
        theme={theme}
        opened={opened}
      />

      <WishLetter
        title={wish.letter_title}
        body={wish.letter_body}
        senderName={wish.sender_name}
        signatureClosing={wish.signature_closing}
        hideSignature={wish.hide_letter_signature}
        formal={wish.formal_address}
        date={wish.birthday_date}
        theme={theme}
        className={letterGround}
      />

      {hasGallery ? (
        <div className={cn("px-5 py-20 sm:px-8 sm:py-24", galleryGround)}>
          <PhotoGallery
            images={content.gallery}
            variant="polaroid"
            eyebrow="Memories"
            title={content.gallery_title.trim() || "স্মৃতির পাতা থেকে"}
            altPrefix={name ? `${bnGenitive(name)} স্মৃতি` : "স্মৃতির ছবি"}
            tone={theme.tone}
            ornament={theme.ornament}
          />
        </div>
      ) : null}

      <CandleSection
        candleCount={wish.candle_count}
        surpriseNote={wish.surprise_note}
        surpriseLead={wish.surprise_lead}
        formal={wish.formal_address}
        senderName={wish.sender_name}
        theme={theme}
        className={candleGround}
      />

      {content.wishes_enabled ? (
        <div className={cn("px-5 py-20 sm:px-8 sm:py-24", wishesGround)}>
          <WishWall
            invitation={invitation}
            initialWishes={wishes}
            mode={mode}
            eyebrow="Birthday Wishes"
            title={name ? `${bnGenitive(name)} জন্য শুভেচ্ছার খাতা` : "শুভেচ্ছার খাতা"}
          />
        </div>
      ) : null}

      <div className={cn("px-5 pt-16 sm:px-8 sm:pt-20", closingGround)}>
        <ShareBlock invitation={invitation} pageUrl={pageUrl} />
        <CreditFooter brand={brand} pageUrl={pageUrl} mode={mode} tone={theme.tone} />
      </div>
    </div>
  );
}
