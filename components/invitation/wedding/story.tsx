"use client";

import { useId } from "react";
import { Reveal, SectionHeading } from "@/components/invitation/sections";
import type { ThemeDefinition } from "@/lib/themes";
import type { PublicInvitation, StoryMoment } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SECTION_PAD, filled } from "./shared";

function hasMoment(moment: StoryMoment): boolean {
  return filled(moment.title) || filled(moment.text) || filled(moment.date_label);
}

export interface WeddingStoryProps {
  invitation: PublicInvitation;
  theme: ThemeDefinition;
}

/**
 * The couple's story as a vertical timeline: a gold rail with a diamond at
 * every chapter. On phones the rail runs down the left; on wide screens it
 * runs down the middle and the chapters alternate sides.
 */
export function WeddingStory({ invitation, theme }: WeddingStoryProps) {
  const headingId = useId();
  const { story, story_title: storyTitle } = invitation.content.wedding;
  const moments = story.filter(hasMoment);
  if (moments.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className={cn("relative bg-inv-base-2", SECTION_PAD)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-paper opacity-50" />
      <div className="relative mx-auto max-w-4xl">
        <SectionHeading
          id={headingId}
          eyebrow="Our Story"
          title={storyTitle.trim() || "আমাদের গল্প"}
          ornament={theme.ornament}
          tone={theme.tone}
        />

        <ol className="relative mx-auto mt-12 max-w-[34rem] sm:mt-14 md:max-w-none">
          <span
            aria-hidden="true"
            className="absolute start-[0.6875rem] top-2 bottom-2 w-px bg-linear-to-b from-inv-accent/80 via-inv-line to-transparent md:start-1/2 md:-translate-x-1/2"
          />
          {moments.map((moment, index) => {
            const right = index % 2 === 1;
            const title = moment.title.trim();
            const dateLabel = moment.date_label.trim();
            const text = moment.text.trim();
            return (
              <Reveal
                as="li"
                key={moment.id}
                delay={0.05}
                className="relative grid ps-11 pb-12 last:pb-0 md:grid-cols-2 md:gap-x-16 md:ps-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute start-0 top-1.5 grid size-6 place-items-center md:start-1/2 md:-translate-x-1/2"
                >
                  <span className="size-3.5 rotate-45 border border-inv-accent bg-inv-base-2" />
                  <span className="absolute size-1.5 rotate-45 bg-inv-accent" />
                </span>
                <div
                  className={cn(
                    "min-w-0",
                    right ? "md:col-start-2 md:text-start" : "md:col-start-1 md:text-end",
                  )}
                >
                  {dateLabel ? (
                    <p
                      className={cn(
                        "font-serif text-[15px] leading-[1.7] font-semibold",
                        theme.tone === "dark" ? "text-inv-accent" : "text-inv-primary-deep",
                      )}
                    >
                      {dateLabel}
                    </p>
                  ) : null}
                  {title ? (
                    <h3 className="mt-0.5 font-serif text-[1.4rem] leading-[1.5] font-semibold text-balance text-inv-ink">
                      {title}
                    </h3>
                  ) : null}
                  {text ? (
                    <p className="mt-2 text-base leading-[1.85] whitespace-pre-line text-pretty text-inv-muted">
                      {text}
                    </p>
                  ) : null}
                </div>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
