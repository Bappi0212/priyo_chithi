"use client";

import { motion, type Transition } from "framer-motion";
import { CalendarHeart, ChevronDown, MapPin } from "lucide-react";
import { useId } from "react";
import { BalloonCluster, BuntingGarland, ConfettiScatter, StarField } from "@/components/ornaments";
import {
  EASE_LUXE,
  getInitial,
  InvitationImage,
  usePrefersReducedMotion,
} from "@/components/invitation/sections";
import { formatEventWhen, getDisplayName, getDisplayNameEn, getMainEvent } from "@/lib/invitation";
import type { ThemeDefinition } from "@/lib/themes";
import type { PublicInvitation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AgeBadge } from "./age-badge";
import { FairyLights } from "./fairy-lights";
import { PortraitFrame } from "./portrait-frame";

export interface BirthdayHeroProps {
  invitation: PublicInvitation;
  theme: ThemeDefinition;
  /** Flips to `true` when the envelope opens; the hero then plays its entrance. */
  opened: boolean;
}

/** Lets the envelope lift off before the hero starts moving underneath it. */
const ENTRANCE_DELAY = 1.25;

function entrance(opened: boolean, reduced: boolean, delay: number, y = 18) {
  const transition: Transition = reduced
    ? { duration: 0 }
    : { duration: 0.85, ease: EASE_LUXE, delay: ENTRANCE_DELAY + delay };
  return {
    initial: false as const,
    animate: opened ? { opacity: 1, y: 0 } : { opacity: 0, y },
    transition,
  };
}

/** Grapheme-ish length, so long names get a calmer size. */
function nameSize(name: string): string {
  const length = Array.from(name).length;
  if (length > 22) return "text-[clamp(1.9rem,8.4vw,2.75rem)]";
  if (length > 12) return "text-[clamp(2.2rem,10vw,3.25rem)]";
  return "text-[clamp(2.75rem,13.5vw,4.75rem)]";
}

/**
 * Birthday invitation hero: bunting and balloons (light themes) or fairy
 * lights under a starry sky (dark themes), the honoree's round portrait
 * with the age rosette stuck on it, the name, and the party's date line.
 */
export function BirthdayHero({ invitation, theme, opened }: BirthdayHeroProps) {
  const titleId = useId();
  const reduced = usePrefersReducedMotion();
  const { content } = invitation;
  const dark = theme.tone === "dark";

  const name = getDisplayName(invitation);
  const nameEn = getDisplayNameEn(invitation);
  const main = getMainEvent(invitation);
  const when = main ? formatEventWhen(main) : "";
  const venue = main?.venue.trim() ?? "";
  const heading = name || "জন্মদিনের নিমন্ত্রণ";

  const badgeTransition: Transition = reduced
    ? { duration: 0 }
    : { type: "spring", stiffness: 240, damping: 15, delay: ENTRANCE_DELAY + 0.75 };

  return (
    <section
      aria-labelledby={titleId}
      className="relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 pt-24 pb-20 text-center sm:pt-28"
    >
      {/* Ground */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 -z-20",
          dark
            ? "bg-[radial-gradient(90%_60%_at_50%_38%,var(--inv-base-2)_0%,var(--inv-base)_72%)]"
            : "bg-[radial-gradient(100%_60%_at_50%_34%,var(--inv-surface)_0%,var(--inv-base)_70%)]",
        )}
      />

      {/* Backdrop */}
      {dark ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <StarField count={54} seed={31} className="text-inv-accent-soft" />
          <div className="absolute top-[22%] left-1/2 size-[30rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--inv-accent)_16%,transparent),transparent)]" />
        </div>
      ) : (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <ConfettiScatter count={30} seed={21} palette={theme.confetti} className="opacity-80" />
          <div className="absolute top-[30%] -left-6 text-inv-muted/50 sm:top-[34%] sm:left-[8%]">
            <BalloonCluster size={78} palette={theme.confetti} className="-scale-x-100 animate-float [animation-delay:1.4s] sm:w-32" />
          </div>
          <div className="absolute top-[58%] -right-5 text-inv-muted/50 sm:top-[48%] sm:right-[8%]">
            <BalloonCluster size={70} palette={theme.confetti.slice(2)} className="animate-float sm:w-28" />
          </div>
        </div>
      )}

      {/* Garland across the top */}
      <motion.div
        data-reveal
        aria-hidden="true"
        {...entrance(opened, reduced, 0, -16)}
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto max-w-6xl",
          dark ? "text-inv-accent-soft" : "text-inv-muted",
        )}
      >
        {dark ? (
          <>
            <FairyLights count={11} className="sm:hidden" />
            <FairyLights count={27} className="hidden sm:block" />
          </>
        ) : (
          <>
            <BuntingGarland count={9} palette={theme.confetti} className="sm:hidden" />
            <BuntingGarland count={21} palette={theme.confetti} className="hidden sm:block" />
          </>
        )}
      </motion.div>

      <motion.p
        data-reveal
        lang="en"
        {...entrance(opened, reduced, 0.1, 12)}
        className={cn(
          "font-display text-[0.8rem] leading-[1.6] font-semibold tracking-[0.34em] uppercase sm:text-sm",
          dark ? "text-inv-accent" : "text-inv-primary-deep",
        )}
      >
        {dark ? "An Evening to Celebrate" : "Let’s Celebrate"}
      </motion.p>

      {/* Portrait with the age rosette */}
      <motion.div
        data-reveal
        initial={false}
        animate={opened ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.92 }}
        transition={reduced ? { duration: 0 } : { duration: 0.95, ease: EASE_LUXE, delay: ENTRANCE_DELAY + 0.2 }}
        className="relative mt-6 w-[min(70vw,17.5rem)] sm:mt-8 sm:w-[19rem]"
      >
        <PortraitFrame tone={theme.tone}>
          <InvitationImage
            image={content.cover}
            alt={name ? `${name} — জন্মদিনের ছবি` : "জন্মদিনের ছবি"}
            initial={getInitial(name)}
            shape="circle"
            sizes="(min-width: 640px) 16rem, 56vw"
            priority
            placeholderVariant={dark ? "rich" : "soft"}
            framed={false}
          />
        </PortraitFrame>
        <motion.div
          data-reveal
          initial={false}
          animate={opened ? { opacity: 1, scale: 1, rotate: 9 } : { opacity: 0, scale: 0.5, rotate: -14 }}
          transition={badgeTransition}
          className="absolute -right-4 -bottom-9 sm:-right-8 sm:-bottom-10"
        >
          <AgeBadge birthday={content.birthday} />
        </motion.div>
      </motion.div>

      <motion.h1
        id={titleId}
        data-reveal
        {...entrance(opened, reduced, 0.45)}
        className={cn(
          "mt-12 max-w-3xl font-serif leading-[1.4] font-bold text-balance break-words sm:mt-14",
          nameSize(heading),
          dark ? "text-gold-foil" : "text-inv-primary-deep",
        )}
      >
        {heading}
      </motion.h1>

      {nameEn ? (
        <motion.p
          data-reveal
          lang="en"
          {...entrance(opened, reduced, 0.55, 12)}
          className="mt-1 max-w-full font-display text-[1.6rem] leading-[1.3] break-words text-inv-muted italic sm:text-[1.9rem]"
        >
          {nameEn}
        </motion.p>
      ) : null}

      {when || venue ? (
        <motion.div
          data-reveal
          {...entrance(opened, reduced, 0.7, 12)}
          className="mt-7 flex max-w-full flex-col items-center gap-2"
        >
          {when ? (
            <p
              className={cn(
                "inline-flex max-w-full items-center gap-2.5 rounded-full border px-5 py-2.5 font-serif text-base leading-[1.6] font-semibold text-inv-ink",
                dark ? "border-inv-line bg-inv-surface/60" : "border-inv-line bg-inv-surface/85 shadow-card",
              )}
            >
              <CalendarHeart aria-hidden="true" className="size-[1.1rem] shrink-0 text-inv-primary" />
              <span className="min-w-0 text-balance">{when}</span>
            </p>
          ) : null}
          {venue ? (
            <p className="inline-flex max-w-full items-start gap-1.5 text-base leading-[1.7] text-inv-muted">
              <MapPin aria-hidden="true" className="mt-[0.3rem] size-4 shrink-0 text-inv-accent" />
              <span className="min-w-0 text-balance break-words">{venue}</span>
            </p>
          ) : null}
        </motion.div>
      ) : null}

      <motion.div
        data-reveal
        aria-hidden="true"
        {...entrance(opened, reduced, 1.1, 0)}
        className="absolute bottom-5 left-1/2 -translate-x-1/2 text-inv-accent"
      >
        <ChevronDown className="size-6 animate-float" strokeWidth={1.5} />
      </motion.div>
    </section>
  );
}
