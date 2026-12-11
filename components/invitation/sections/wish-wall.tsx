"use client";

import { useId, type ReactNode } from "react";
import type { ExperienceMode } from "@/components/invitation/types";
import { bnGenitive } from "@/lib/bn";
import { getDisplayName, hasEvents } from "@/lib/invitation";
import { resolveTheme, type OrnamentStyle } from "@/lib/themes";
import type { GuestWish, PublicInvitation, Tradition } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";
import { useWishes } from "./use-wishes";
import { legiblePrimaryStyle } from "./utils";
import { WishForm } from "./wish-form";
import { WishList } from "./wish-list";

export interface WishWallProps {
  invitation: PublicInvitation;
  /** Server-rendered wishes, newest first. */
  initialWishes: GuestWish[];
  mode: ExperienceMode;
  title?: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  /** Divider ornament under the heading. Defaults to the theme's; `false` hides it. */
  ornament?: OrnamentStyle | false;
  /** Cards shown before "আরও দেখুন". */
  pageSize?: number;
  className?: string;
}

/** What a wedding's tradition calls a guest's blessing; other pages wish well. */
const BLESSING: Record<Tradition, string> = {
  islamic: "দোয়া",
  hindu: "আশীর্বাদ",
  universal: "শুভকামনা",
};

function blessingWord(invitation: PublicInvitation): string {
  return invitation.type === "wedding"
    ? BLESSING[invitation.content.wedding.tradition] ?? BLESSING.universal
    : BLESSING.universal;
}

/**
 * The guest wish wall: the wish / RSVP form and the live list of wishes.
 * Renders nothing when the invitation has wishes turned off.
 */
export function WishWall({
  invitation,
  initialWishes,
  mode,
  title,
  subtitle,
  eyebrow,
  ornament,
  pageSize,
  className,
}: WishWallProps) {
  const headingId = useId();
  const enabled = invitation.content.wishes_enabled;
  const { wishes, addWish, highlightId } = useWishes({
    slug: invitation.slug,
    initialWishes,
    live: enabled && mode === "live",
  });
  if (!enabled) return null;

  const theme = resolveTheme(invitation.theme, invitation.type);
  const rsvp = invitation.content.rsvp_enabled && hasEvents(invitation.type);
  const isWishPage = invitation.type === "birthday_wish";

  // Wedding cards use the traditional word শুভকামনা; birthday pages say শুভেচ্ছা.
  const wishWord = invitation.type === "wedding" ? "শুভকামনা" : "শুভেচ্ছা";
  const defaultTitle = rsvp ? `${wishWord} জানান ও উপস্থিতি নিশ্চিত করুন` : `${wishWord} জানান`;
  // A wish letter is about one person, so its wall speaks of them by name.
  const name = isWishPage ? getDisplayName(invitation) : "";
  const genitive = name ? bnGenitive(name) : "";
  const defaultSubtitle = rsvp
    ? `আপনার উপস্থিতি ও ${blessingWord(invitation)} আমাদের কাছে সবচেয়ে বড় উপহার।`
    : isWishPage
      ? genitive
        ? `${genitive} জন্মদিনে আপনার শুভেচ্ছাটুকুও এখানে লিখে রাখুন — সব ভালোবাসা জমা থাকুক এক খাতায়।`
        : "আপনার শুভেচ্ছাটুকুও এখানে লিখে রাখুন — জন্মদিনের সব ভালোবাসা জমা থাকুক এক খাতায়।"
      : "দুটি লাইনের ভালোবাসাও অনেক বড় উপহার।";
  const emptyText = isWishPage
    ? genitive
      ? `${genitive} শুভেচ্ছার খাতার প্রথম পাতাটা আপনার কথা দিয়েই শুরু হোক।`
      : "শুভেচ্ছার খাতার প্রথম পাতাটা আপনার কথা দিয়েই শুরু হোক।"
    : undefined;

  return (
    <section aria-labelledby={headingId} className={cn("w-full", className)}>
      <SectionHeading
        id={headingId}
        eyebrow={eyebrow ?? (rsvp ? "RSVP & Wishes" : "Wishes")}
        title={title ?? defaultTitle}
        subtitle={subtitle ?? defaultSubtitle}
        ornament={ornament ?? theme.ornament}
        tone={theme.tone}
      />
      <div
        style={legiblePrimaryStyle(theme)}
        className="mx-auto mt-10 grid max-w-xl gap-10 lg:max-w-6xl lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start lg:gap-12"
      >
        <Reveal className="lg:sticky lg:top-8">
          <WishForm invitation={invitation} mode={mode} onSubmitted={addWish} />
        </Reveal>
        <Reveal delay={0.1}>
          <WishList
            wishes={wishes}
            showAttendance={rsvp}
            highlightId={highlightId}
            pageSize={pageSize}
            emptyText={emptyText}
          />
        </Reveal>
      </div>
    </section>
  );
}
