"use client";

import { useId } from "react";
import { WaxSeal } from "@/components/brand";
import { JamdaniFrame, LotusMotif, ThemeOrnament } from "@/components/ornaments";
import { Paragraphs, Reveal, SectionHeading } from "@/components/invitation/sections";
import type { ThemeDefinition } from "@/lib/themes";
import type { PublicInvitation } from "@/lib/types";
import { SECTION_PAD, filled, jamdaniFor } from "./shared";

export interface WeddingLetterProps {
  invitation: PublicInvitation;
  theme: ThemeDefinition;
}

/**
 * The invitation itself, set as stationery: a sealed parchment card in a
 * woven Jamdani frame with the message and the hosts' sign-off.
 * Renders nothing until there is a message or a hosts line.
 */
export function WeddingLetter({ invitation, theme }: WeddingLetterProps) {
  const headingId = useId();
  const { message, hosts_line: hostsLine } = invitation.content;
  if (!filled(message) && !filled(hostsLine)) return null;

  return (
    <section aria-labelledby={headingId} className={`relative bg-inv-base ${SECTION_PAD}`}>
      <Reveal className="relative mx-auto max-w-[36rem] pt-9">
        <div className="absolute top-0 left-1/2 z-10 -translate-x-1/2">
          <WaxSeal size={72}>
            <LotusMotif size={30} />
          </WaxSeal>
        </div>
        <JamdaniFrame
          variant={jamdaniFor(theme.ornament)}
          band={12}
          gap={14}
          ornamentClassName="text-inv-accent/55"
          className="rounded-[0.35rem] bg-inv-surface bg-paper shadow-card ring-1 ring-inv-line"
        >
          <div className="px-2 pt-10 pb-4 text-center sm:px-8 sm:pt-12 sm:pb-6">
            <SectionHeading
              id={headingId}
              eyebrow="Our Invitation"
              title="সাদর আমন্ত্রণ"
              ornament={theme.ornament}
              tone={theme.tone}
              reveal={false}
            />
            {filled(message) ? (
              <Paragraphs
                text={message}
                className="mx-auto mt-7 max-w-[34rem] space-y-5"
                paragraphClassName="font-serif text-[17px] leading-[1.9] text-inv-ink"
              />
            ) : null}
            {filled(hostsLine) ? (
              <div className="mt-9 flex flex-col items-center gap-3">
                <span
                  aria-hidden="true"
                  className="block h-px w-24 bg-linear-to-r from-transparent via-inv-accent to-transparent"
                />
                <p className="max-w-[26rem] font-serif text-base leading-[1.9] font-medium text-balance text-inv-primary">
                  {hostsLine}
                </p>
              </div>
            ) : null}
          </div>
        </JamdaniFrame>
        <div className="mt-8 flex justify-center">
          <ThemeOrnament ornament={theme.ornament} tone={theme.tone} placement="divider" className="w-48 opacity-70" />
        </div>
      </Reveal>
    </section>
  );
}
