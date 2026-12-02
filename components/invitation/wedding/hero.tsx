"use client";

import { motion } from "framer-motion";
import { ChevronDown, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { CoupleMonogram } from "@/components/art";
import { AlponaRosette, JamdaniBorder, LotusMotif } from "@/components/ornaments";
import {
  InvitationImage,
  getInitial,
  usePrefersReducedMotion,
} from "@/components/invitation/sections";
import {
  BN_MONTHS,
  formatBanglaCalendarDate,
  formatBnTime,
  formatBnWeekday,
  parseYmd,
  toBnDigits,
} from "@/lib/bn";
import { BLESSINGS, getDisplayName, getMainEvent } from "@/lib/invitation";
import type { ThemeDefinition } from "@/lib/themes";
import type { PublicInvitation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ARCH_FRAME, ARCH_INNER, CornerSet, EASE, PrimaryGround, filled, jamdaniFor } from "./shared";

/** Seconds after the seal is pressed: the hero rises while the envelope lifts away. */
const ENTRANCE_AFTER_ENVELOPE = 1.45;

interface RiseProps {
  opened: boolean;
  /** Seconds after the entrance starts. */
  delay: number;
  y?: number;
  className?: string;
  children: ReactNode;
}

/**
 * A hero element that waits hidden under the envelope and rises into view
 * once it opens. Pages that start opened render it in place, unanimated.
 */
function Rise({ opened, delay, y = 18, className, children }: RiseProps) {
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div
      data-reveal
      initial={false}
      animate={opened ? { opacity: 1, y: 0 } : { opacity: 0, y: reduced ? 0 : y }}
      transition={
        reduced
          ? { duration: 0.3, delay: 0.15 }
          : { duration: 0.9, delay: ENTRANCE_AFTER_ENVELOPE + delay, ease: EASE }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** A short gold hairline that fades out at both ends. */
function Hairline({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block h-px bg-linear-to-r from-transparent via-inv-accent-soft/70 to-transparent", className)}
    />
  );
}

/** Ivory arch with the couple's monogram, shown until a photo is added. */
function MonogramArch({ groom, bride, label }: { groom: string; bride: string; label: string }) {
  const initials = [groom, bride].filter(filled).map((name) => getInitial(name));
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "@container relative isolate grid w-full place-items-center overflow-hidden bg-[radial-gradient(120%_90%_at_50%_34%,var(--inv-surface)_0%,var(--inv-base-2)_100%)] shadow-[inset_0_0_0_1px_var(--inv-line)]",
        ARCH_FRAME,
      )}
    >
      <AlponaRosette
        className="absolute top-1/2 left-1/2 h-auto w-[120%] max-w-none -translate-x-1/2 -translate-y-1/2 text-inv-accent opacity-[0.2]"
      />
      <span aria-hidden="true" className={cn("absolute inset-[5%] border border-inv-accent/45", ARCH_INNER)}>
        <span className={cn("absolute inset-[3%] border border-inv-accent/25", ARCH_INNER)} />
      </span>
      <span aria-hidden="true" className="relative flex flex-col items-center text-inv-primary">
        {initials.length === 2 ? (
          <CoupleMonogram first={initials[0]} second={initials[1]} size={52} className="font-semibold" />
        ) : initials.length === 1 ? (
          <span className="font-serif text-[30cqw] leading-[1.4] font-semibold">{initials[0]}</span>
        ) : null}
        <LotusMotif className="mt-1 h-auto w-[18cqw] text-inv-accent" />
      </span>
    </div>
  );
}

/** `শুক্রবার │ ১৫ │ জানুয়ারি ২০২৭` — the classic wedding-card date block. */
function DateBlock({ date }: { date: string }) {
  const ymd = parseYmd(date);
  if (!ymd) return null;
  return (
    <div className="grid w-full max-w-[21rem] grid-cols-[1fr_auto_1fr] items-center">
      <p className="pe-4 text-end font-serif text-[17px] leading-[1.7] text-inv-on-primary/90">
        {formatBnWeekday(date)}
      </p>
      <p className="border-x border-inv-accent-soft/45 px-5 font-serif text-[2.75rem] leading-[1.35] font-semibold text-inv-accent-soft tabular-nums sm:text-[3.25rem]">
        {toBnDigits(ymd.day)}
      </p>
      <p className="flex flex-col ps-4 text-start font-serif leading-[1.55]">
        <span className="text-[17px] text-inv-on-primary/90">{BN_MONTHS[ymd.month - 1]}</span>
        <span className="text-[15px] text-inv-on-primary/70">{toBnDigits(ymd.year)}</span>
      </p>
    </div>
  );
}

export interface WeddingHeroProps {
  invitation: PublicInvitation;
  theme: ThemeDefinition;
  opened: boolean;
  headingId: string;
  /** Id of the element the scroll cue leads to (the start of the page body). */
  scrollTargetId: string;
}

/**
 * Cover of the wedding card: the tradition's blessing, the couple's names
 * joined by an ornamental "ও", their photograph in an ornamented arch, and
 * the main event's date and venue on the theme's jewel-toned ground.
 */
export function WeddingHero({ invitation, theme, opened, headingId, scrollTargetId }: WeddingHeroProps) {
  const { content } = invitation;
  const { groom, bride, tradition } = content.wedding;
  const groomName = groom.name_bn.trim();
  const brideName = bride.name_bn.trim();
  const englishNames = [groom.name_en, bride.name_en].map((name) => name.trim()).filter(Boolean);
  const displayName = getDisplayName(invitation);
  const blessing = BLESSINGS[tradition].text;
  // The universal blessing already says "শুভ বিবাহ"; do not repeat it as the eyebrow.
  const showEyebrow = tradition !== "universal";

  const main = getMainEvent(invitation);
  const date = main && parseYmd(main.date) ? main.date : "";
  const time = main ? formatBnTime(main.time) : "";
  const banglaDate = formatBanglaCalendarDate(date);
  const venue = main?.venue.trim() ?? "";

  const coupleLabel = displayName ? `${displayName} — শুভ বিবাহ` : "শুভ বিবাহ";

  return (
    <section
      aria-labelledby={headingId}
      className="relative isolate flex min-h-svh flex-col overflow-hidden text-inv-on-primary"
    >
      <PrimaryGround ornament={theme.ornament} seed={3} />

      {/* Card edge: a fine double gold rule with the theme's corner pieces. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-2.5 sm:inset-4">
        <div className="absolute inset-0 rounded-[1.1rem] border border-inv-accent-soft/35" />
        <div className="absolute inset-1.5 rounded-[0.85rem] border border-inv-accent-soft/15" />
        <CornerSet
          ornament={theme.ornament}
          sizeClassName="size-20 sm:size-28 lg:size-36"
          className="text-inv-accent-soft/60"
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pt-16 pb-10 text-center sm:px-10 sm:pt-20 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] lg:content-center lg:gap-x-16 lg:pt-24 lg:pb-14">
        <div className="flex w-full flex-col items-center lg:col-start-1 lg:row-start-1 lg:self-end">
          <Rise opened={opened} delay={0} y={12}>
            <p className="font-serif text-[17px] leading-[1.8] font-medium text-inv-accent-soft sm:text-lg">
              {blessing}
            </p>
            <div className="mt-2 flex items-center justify-center gap-2 text-inv-accent-soft/80">
              <Hairline className="w-10" />
              <LotusMotif size={22} />
              <Hairline className="w-10" />
            </div>
          </Rise>

          <Rise opened={opened} delay={0.15} className="mt-7 w-full sm:mt-9">
            {showEyebrow ? (
              <p className="font-serif text-lg leading-[1.7] text-inv-on-primary/85">শুভ বিবাহ</p>
            ) : null}
            <h1
              id={headingId}
              className={cn(
                "mx-auto font-serif text-[2.6rem] leading-[1.4] font-semibold text-balance break-words text-inv-on-primary sm:text-[3.5rem] lg:text-[4.4rem]",
                showEyebrow && "mt-1",
              )}
            >
              {groomName && brideName ? (
                <>
                  <span className="block">{groomName}</span>
                  <span className="my-1 flex items-center justify-center gap-3 text-inv-accent-soft sm:my-2">
                    <Hairline className="w-12 sm:w-16" />
                    <span className="text-[1.65rem] leading-[1.5] font-medium sm:text-[2rem]">ও</span>
                    <Hairline className="w-12 sm:w-16" />
                  </span>
                  <span className="block">{brideName}</span>
                </>
              ) : (
                displayName || "শুভ বিবাহ"
              )}
            </h1>
            {englishNames.length > 0 ? (
              <p
                lang="en"
                className="mt-3 font-display text-[1.45rem] leading-[1.4] text-balance text-inv-accent-soft italic sm:text-[1.75rem]"
              >
                {englishNames.join(" & ")}
              </p>
            ) : null}
          </Rise>
        </div>

        <Rise
          opened={opened}
          delay={0.3}
          y={24}
          className="mt-10 w-full lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-center"
        >
          <div className="relative mx-auto w-[min(68vw,16.5rem)] p-3 sm:w-[19rem] lg:w-full">
            <div aria-hidden="true" className={cn("absolute inset-0 border border-inv-accent-soft/55", ARCH_FRAME)} />
            <CornerSet
              ornament={theme.ornament}
              corners={["tl", "tr"]}
              sizeClassName="size-16 sm:size-20"
              insetClassName="-inset-2"
              className="text-inv-accent-soft"
            />
            {content.cover ? (
              <InvitationImage
                image={content.cover}
                alt={content.cover.caption.trim() || coupleLabel}
                initial={getInitial(groomName || brideName || displayName, "শু")}
                sizes="(min-width: 1024px) 21rem, (min-width: 640px) 19rem, 68vw"
                priority
                className="shadow-luxe"
              />
            ) : (
              <MonogramArch groom={groomName} bride={brideName} label={coupleLabel} />
            )}
          </div>
          <div aria-hidden="true" className="mt-3 flex items-center justify-center gap-1.5 text-inv-accent-soft/70">
            <span className="size-1 rounded-full bg-current" />
            <span className="size-1.5 rotate-45 bg-current" />
            <span className="size-1 rounded-full bg-current" />
          </div>
        </Rise>

        {date || venue ? (
          <Rise
            opened={opened}
            delay={0.45}
            className="mt-10 flex w-full flex-col items-center lg:col-start-1 lg:row-start-2 lg:mt-12 lg:self-start"
          >
            {date ? (
              <>
                <Hairline className="mb-4 w-full max-w-[21rem]" />
                <DateBlock date={date} />
                <Hairline className="mt-4 w-full max-w-[21rem]" />
                {time || banglaDate ? (
                  <p className="mt-4 text-[15px] leading-[1.8] text-inv-on-primary/75">
                    {[time, banglaDate].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
              </>
            ) : null}
            {venue ? (
              <p className="mt-2 flex max-w-xs items-start justify-center gap-1.5 font-serif text-[17px] leading-[1.7] text-inv-on-primary">
                <MapPin aria-hidden="true" className="mt-[0.3em] size-4 shrink-0 text-inv-accent-soft" />
                <span>{venue}</span>
              </p>
            ) : null}
          </Rise>
        ) : null}
      </div>

      <Rise opened={opened} delay={0.8} y={0} className="relative flex justify-center pb-8">
        <a
          href={`#${scrollTargetId}`}
          className="flex min-h-11 min-w-11 flex-col items-center gap-0.5 rounded-full px-3 text-[15px] leading-[1.6] text-inv-on-primary/70 transition-colors hover:text-inv-accent-soft focus-visible:outline-inv-accent-soft"
        >
          <span>নিমন্ত্রণপত্রটি পড়ুন</span>
          <ChevronDown aria-hidden="true" className="size-5 text-inv-accent-soft motion-safe:animate-float" />
        </a>
      </Rise>

      <JamdaniBorder
        variant={jamdaniFor(theme.ornament)}
        height={16}
        className="relative text-inv-accent-soft/80"
      />
    </section>
  );
}
