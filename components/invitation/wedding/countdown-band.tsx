"use client";

import { JamdaniBorder } from "@/components/ornaments";
import { Countdown, Reveal } from "@/components/invitation/sections";
import { formatEventWhen, getCountdownTargetMs, getMainEvent } from "@/lib/invitation";
import type { ThemeDefinition } from "@/lib/themes";
import type { PublicInvitation } from "@/lib/types";
import { ON_PRIMARY_TOKENS, PrimaryGround, jamdaniFor } from "./shared";

export interface WeddingCountdownBandProps {
  invitation: PublicInvitation;
  theme: ThemeDefinition;
}

/**
 * The live countdown to the main event on a jewel-toned band edged with
 * woven Jamdani borders. Renders nothing until the main event has a date.
 */
export function WeddingCountdownBand({ invitation, theme }: WeddingCountdownBandProps) {
  const targetMs = getCountdownTargetMs(invitation);
  if (targetMs === null) return null;
  const main = getMainEvent(invitation);
  const title = main?.title.trim() ?? "";
  const when = main ? formatEventWhen(main) : "";
  const variant = jamdaniFor(theme.ornament);

  return (
    <section aria-label="শুভক্ষণের অপেক্ষা" className="relative isolate overflow-hidden text-inv-on-primary">
      <PrimaryGround ornament={theme.ornament} seed={7} backdropClassName="-bottom-full" />
      <JamdaniBorder variant={variant} height={14} className="text-inv-accent-soft/75" />
      <div style={ON_PRIMARY_TOKENS} className="relative px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <Reveal as="p" className="mb-5 font-display text-[0.8rem] leading-[1.6] font-semibold tracking-[0.32em] text-inv-accent uppercase">
            <span lang="en">Save the Date</span>
          </Reveal>
          <Countdown targetMs={targetMs} variant="rings" className="w-full" />
          {when ? (
            <Reveal delay={0.1} className="mt-7 flex flex-col items-center gap-1">
              {title ? (
                <p className="font-serif text-lg leading-[1.7] font-semibold text-inv-ink">{title}</p>
              ) : null}
              <p className="text-base leading-[1.8] text-inv-muted">{when}</p>
            </Reveal>
          ) : null}
        </div>
      </div>
      <JamdaniBorder variant={variant} height={14} className="text-inv-accent-soft/75" />
    </section>
  );
}
