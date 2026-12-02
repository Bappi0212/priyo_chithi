"use client";

import { useId } from "react";
import { WaxSeal } from "@/components/brand";
import { getInitial, Paragraphs, Reveal, SectionHeading } from "@/components/invitation/sections";
import type { ThemeDefinition } from "@/lib/themes";
import { cn, splitParagraphs } from "@/lib/utils";

export interface InvitationNoteProps {
  message: string;
  hostsLine: string;
  /** Honoree's name, pressed into the wax seal as its initial. */
  name: string;
  theme: ThemeDefinition;
  className?: string;
}

/**
 * The invitation message as a friendly note card: a wax seal with the
 * honoree's initial, the heading, the message paragraphs and the hosts'
 * signature line. Renders nothing when both message and hosts are empty.
 */
export function InvitationNote({ message, hostsLine, name, theme, className }: InvitationNoteProps) {
  const headingId = useId();
  const hosts = hostsLine.trim();
  const hasMessage = splitParagraphs(message).length > 0;
  if (!hasMessage && !hosts) return null;

  const dark = theme.tone === "dark";

  return (
    <section aria-labelledby={headingId} className={cn("w-full", className)}>
      <Reveal className="relative mx-auto max-w-[34rem] pt-8">
        <div
          className={cn(
            "relative rounded-[2rem] border border-inv-line bg-inv-surface px-6 pt-14 pb-10 text-center sm:px-11 sm:pb-12",
            dark
              ? "shadow-[0_30px_60px_-40px_rgb(0_0_0/0.8)]"
              : "shadow-[0_28px_56px_-40px_color-mix(in_oklab,var(--inv-primary-deep)_55%,transparent)]",
          )}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-[1.6rem] border border-inv-line/70"
          />
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-x-10 top-2 h-px bg-linear-to-r from-transparent to-transparent",
              dark ? "via-inv-accent/60" : "via-inv-primary/40",
            )}
          />
          <span className="absolute -top-9 left-1/2 -translate-x-1/2">
            <WaxSeal size={68}>{getInitial(name, "জ")}</WaxSeal>
          </span>

          <SectionHeading
            id={headingId}
            eyebrow="You’re Invited"
            title="সাদর আমন্ত্রণ"
            ornament={theme.ornament}
            tone={theme.tone}
            reveal={false}
            className="relative"
          />

          {hasMessage ? (
            <Paragraphs
              text={message}
              className="relative mt-7 space-y-5"
              paragraphClassName="text-[17px] text-inv-ink sm:text-lg"
            />
          ) : null}

          {hosts ? (
            <div className="relative mt-9 flex flex-col items-center gap-3">
              <span
                aria-hidden="true"
                className="h-px w-16 bg-linear-to-r from-transparent via-inv-accent to-transparent"
              />
              <p className="max-w-full font-serif text-[1.05rem] leading-[1.8] font-semibold text-balance break-words text-inv-primary-deep">
                {hosts}
              </p>
            </div>
          ) : null}
        </div>
      </Reveal>
    </section>
  );
}
