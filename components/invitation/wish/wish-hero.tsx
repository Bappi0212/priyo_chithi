"use client";

import { RoseSprig, SparkleMotif, ThemeOrnament } from "@/components/ornaments";
import { getInitial, InvitationImage, usePrefersReducedMotion } from "@/components/invitation/sections";
import type { ThemeDefinition } from "@/lib/themes";
import type { ImageAsset } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HeroRise } from "./hero-rise";
import { Postmark } from "./postmark";
import { Signature } from "./signature";

export interface WishHeroProps {
  /** Recipient's Bengali name (may be empty while the admin is still typing). */
  name: string;
  /** Recipient's full formal name, shown as a quiet subtitle under the display name. `""` hides it. */
  fullName: string;
  /** Optional Latin name. */
  nameEn: string;
  cover: ImageAsset | null;
  relationLine: string;
  message: string;
  /** `YYYY-MM-DD` or `""`. */
  birthdayDate: string;
  senderName: string;
  /** Closing word before the signature ("ইতি,"); `""` keeps the default. */
  signatureClosing: string;
  theme: ThemeDefinition;
  opened: boolean;
}

/* Stars that hang around the portrait on night themes (positions in % of the frame). */
const PORTRAIT_STARS = [
  { left: "-14%", top: "8%", size: 22, delay: "0s" },
  { left: "104%", top: "22%", size: 14, delay: "-1.1s" },
  { left: "-8%", top: "58%", size: 12, delay: "-2s" },
  { left: "100%", top: "70%", size: 20, delay: "-0.6s" },
  { left: "88%", top: "-6%", size: 10, delay: "-1.7s" },
] as const;

function PortraitDecor({ dark, rose }: { dark: boolean; rose: boolean }) {
  if (rose) {
    return (
      <>
        <RoseSprig
          size={78}
          className="pointer-events-none absolute -bottom-10 -left-11 -rotate-[24deg] text-inv-primary sm:-left-14"
        />
        <RoseSprig
          size={64}
          className="pointer-events-none absolute -right-9 -bottom-8 rotate-[28deg] -scale-x-100 text-inv-primary opacity-80 sm:-right-12"
        />
      </>
    );
  }
  return (
    <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0", dark ? "text-inv-accent-soft" : "text-inv-accent")}>
      {PORTRAIT_STARS.map((star) => (
        <span
          key={`${star.left}-${star.top}`}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: star.left, top: star.top }}
        >
          {/* Out of step so the sky shimmers rather than blinks. */}
          <span
            className="block animate-twinkle motion-reduce:animate-none"
            style={{ animationDelay: star.delay }}
          >
            <SparkleMotif size={star.size} rays={star.size > 16} />
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Opening scene of the wish letter: "শুভ জন্মদিন" and the recipient's name,
 * the portrait in a soft arch with roses or stars, the birthday postmark,
 * the relation line, the short message and the sender's signature.
 */
export function WishHero({
  name,
  fullName,
  nameEn,
  cover,
  relationLine,
  message,
  birthdayDate,
  senderName,
  signatureClosing,
  theme,
  opened,
}: WishHeroProps) {
  const reducedMotion = usePrefersReducedMotion();
  const dark = theme.tone === "dark";
  const rose = theme.ornament === "rose";
  const rise = { opened, reducedMotion };
  const relation = relationLine.trim();
  const note = message.trim();
  const formalName = fullName.trim();
  const closing = signatureClosing.trim();

  return (
    <section
      aria-labelledby="wish-hero-title"
      className="relative isolate flex min-h-svh items-center bg-linear-to-b from-inv-base via-inv-base to-inv-base-2 px-5 pt-16 pb-14 sm:px-8 lg:py-24"
    >
      <ThemeOrnament ornament={theme.ornament} tone={theme.tone} placement="backdrop" seed={11} className="-z-10" />
      {dark ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[6%] left-1/2 -z-10 size-[34rem] max-w-[140vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--inv-base-2),transparent)] lg:top-1/2 lg:left-[30%] lg:-translate-y-1/2"
        />
      ) : null}

      <div className="relative mx-auto grid w-full max-w-5xl items-center gap-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-20">
        <HeroRise {...rise} delay={0.25} y={22} scale={0.97} className="mx-auto w-[min(62vw,15rem)] sm:w-68 lg:w-full">
          <div className="relative">
            <span
              aria-hidden="true"
              className="absolute -inset-2.5 rounded-t-[50%_37.5%] rounded-b-[7%_5.25%] border border-inv-line"
            />
            {dark ? (
              <span
                aria-hidden="true"
                className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,var(--inv-accent),transparent)] opacity-20"
              />
            ) : null}
            <InvitationImage
              image={cover}
              alt={name ? `${name} — জন্মদিনের ছবি` : "জন্মদিনের ছবি"}
              initial={getInitial(name)}
              shape="arch"
              priority
              sizes="(min-width: 1024px) 352px, (min-width: 640px) 272px, 62vw"
              className="shadow-[0_28px_60px_-30px_rgb(0_0_0/0.55)]"
            />
            <PortraitDecor dark={dark} rose={rose} />
            <HeroRise
              {...rise}
              delay={1.05}
              y={-10}
              scale={1.15}
              className="absolute -top-4 -right-8 rotate-[12deg] sm:-right-10"
            >
              <Postmark date={birthdayDate} />
            </HeroRise>
          </div>
        </HeroRise>

        <div className="flex min-w-0 flex-col items-center text-center lg:items-start lg:text-start">
          <h1 id="wish-hero-title" className="flex max-w-full flex-col items-center lg:items-start">
            <HeroRise
              {...rise}
              as="span"
              delay={0.1}
              className="flex items-center gap-3 font-serif text-[1.35rem] leading-[1.6] font-semibold text-inv-primary sm:text-2xl"
            >
              <span aria-hidden="true" className="h-px w-8 bg-linear-to-r from-transparent to-current opacity-60 lg:hidden" />
              শুভ জন্মদিন
              <span aria-hidden="true" className="h-px w-8 bg-linear-to-l from-transparent to-current opacity-60" />
            </HeroRise>
            {name ? (
              <HeroRise
                {...rise}
                as="span"
                delay={0.4}
                y={22}
                className={cn(
                  "mt-1 block max-w-full font-serif text-[3.1rem] leading-[1.45] font-bold text-balance [overflow-wrap:anywhere] sm:text-[4rem] lg:text-[5.4rem] lg:leading-[1.4]",
                  dark ? "text-inv-accent-soft" : "text-inv-primary-deep",
                )}
              >
                {name}
              </HeroRise>
            ) : null}
          </h1>

          {formalName ? (
            <HeroRise {...rise} delay={0.46} className="mt-1 max-w-full">
              <p className="flex max-w-full items-center justify-center gap-3 font-serif text-[1.08rem] leading-[1.7] tracking-[0.04em] text-inv-muted sm:text-[1.15rem] lg:justify-start">
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-linear-to-r from-transparent to-current opacity-50 lg:hidden" />
                <span className="min-w-0 text-balance [overflow-wrap:anywhere]">{formalName}</span>
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-linear-to-l from-transparent to-current opacity-50" />
              </p>
            </HeroRise>
          ) : null}

          {nameEn ? (
            <HeroRise {...rise} delay={formalName ? 0.54 : 0.5} className={formalName ? "mt-0.5" : undefined}>
              <p lang="en" className="font-display text-[1.6rem] leading-[1.5] text-inv-muted italic sm:text-[1.85rem]">
                {nameEn}
              </p>
            </HeroRise>
          ) : null}

          {relation ? (
            <HeroRise {...rise} delay={0.6} className="mt-4">
              <p className="font-serif text-[1.1rem] leading-[1.8] text-pretty text-inv-ink/85">
                <span aria-hidden="true" className="text-inv-accent">‘</span>
                {relation}
                <span aria-hidden="true" className="text-inv-accent">’</span>
              </p>
            </HeroRise>
          ) : null}

          <HeroRise {...rise} delay={0.7} className="mt-6 flex w-full justify-center lg:justify-start">
            {/* A sized wrapper: dividers with their own width classes ignore a className width. */}
            <div className="flex w-56 max-w-full justify-center">
              <ThemeOrnament ornament={theme.ornament} tone={theme.tone} placement="divider" />
            </div>
          </HeroRise>

          {note ? (
            <HeroRise {...rise} delay={0.82} className="mt-6 max-w-[30rem]">
              <p className="font-serif text-[1.15rem] leading-[1.95] whitespace-pre-line text-pretty text-inv-ink sm:text-[1.25rem]">
                {note}
              </p>
            </HeroRise>
          ) : null}

          {senderName.trim() ? (
            <HeroRise {...rise} delay={0.95} className="mt-8">
              <Signature
                name={senderName}
                size="lg"
                align="center"
                closing={closing || undefined}
                className="lg:items-start lg:text-start"
              />
            </HeroRise>
          ) : null}
        </div>
      </div>
    </section>
  );
}
