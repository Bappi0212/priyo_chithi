"use client";

import { useId, type CSSProperties } from "react";
import { Reveal, SectionHeading } from "@/components/invitation/sections";
import type { ThemeDefinition } from "@/lib/themes";
import type { PartyHighlight } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getHighlightIcon } from "./highlight-icons";

export interface PartyHighlightsProps {
  highlights: PartyHighlight[];
  theme: ThemeDefinition;
  title?: string;
  className?: string;
}

/** Playful sticker tilt for the pastel medallions, alternating left and right. */
const TILTS = [-7, 5, -4, 7, -6, 4] as const;

function hasContent(item: PartyHighlight): boolean {
  return Boolean(item.title.trim() || item.description.trim());
}

/**
 * The party programme: each moment (time, title, a line of description) on
 * its own card, threaded along a rail of icon medallions. Light themes get
 * colourful tilted stickers in the theme's confetti colours; dark themes get
 * quiet gold-rimmed medallions. Renders nothing when no item has text.
 */
export function PartyHighlights({
  highlights,
  theme,
  title = "আনন্দ আয়োজনে যা থাকছে",
  className,
}: PartyHighlightsProps) {
  const headingId = useId();
  const items = highlights.filter(hasContent);
  if (items.length === 0) return null;

  const dark = theme.tone === "dark";
  const palette = theme.confetti;

  return (
    <section aria-labelledby={headingId} className={cn("w-full", className)}>
      <SectionHeading
        id={headingId}
        eyebrow={dark ? "The Evening" : "Party Fun"}
        title={title}
        subtitle="হাসি, খেলা আর মিষ্টিমুখ — দিনটা জুড়ে থাকছে এমন সব আয়োজন।"
        ornament={theme.ornament}
        tone={theme.tone}
      />

      <ol className="relative mx-auto mt-12 max-w-2xl">
        {items.map((item, index) => {
          const Icon = getHighlightIcon(item.icon);
          const colour = palette[index % palette.length];
          const medallionStyle: CSSProperties | undefined = dark
            ? undefined
            : {
                backgroundColor: `color-mix(in oklab, ${colour} 34%, var(--inv-surface))`,
                rotate: `${TILTS[index % TILTS.length]}deg`,
              };
          const time = item.time_label.trim();
          const itemTitle = item.title.trim();
          const description = item.description.trim();

          return (
            <Reveal
              as="li"
              key={item.id}
              delay={Math.min(index, 4) * 0.06}
              className="relative flex items-start gap-4 pb-5 last:pb-0 sm:gap-6"
            >
              {index < items.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute start-7 top-14 bottom-0 w-0 -translate-x-px border-s-2 sm:start-9 sm:top-[4.5rem]",
                    dark ? "border-solid border-inv-accent/30" : "border-dashed border-inv-primary/25",
                  )}
                />
              ) : null}
              <span
                aria-hidden="true"
                style={medallionStyle}
                className={cn(
                  "relative z-10 grid size-14 shrink-0 place-items-center rounded-full sm:size-[4.5rem]",
                  dark
                    ? "border border-inv-accent/60 bg-inv-base text-inv-accent shadow-[0_0_0_5px_var(--inv-base-2),0_0_24px_-6px_color-mix(in_oklab,var(--inv-accent)_55%,transparent)]"
                    : "text-inv-ink shadow-[0_0_0_5px_var(--inv-base-2),0_10px_18px_-12px_color-mix(in_oklab,var(--inv-primary-deep)_60%,transparent)]",
                )}
              >
                {dark ? (
                  <span className="pointer-events-none absolute inset-1 rounded-full border border-inv-accent/25" />
                ) : null}
                <Icon className="relative size-6 sm:size-7" strokeWidth={1.6} />
              </span>

              <article
                className={cn(
                  "relative min-w-0 flex-1 rounded-[1.5rem] border px-5 py-4 sm:px-6 sm:py-5",
                  dark
                    ? "border-inv-line bg-inv-surface/80"
                    : "border-inv-line bg-inv-surface shadow-[0_16px_32px_-28px_color-mix(in_oklab,var(--inv-primary-deep)_55%,transparent)]",
                )}
              >
                {time ? (
                  <p
                    className={cn(
                      "font-serif text-[15px] leading-[1.7] font-semibold",
                      dark ? "text-inv-accent" : "text-inv-primary-deep",
                    )}
                  >
                    {time}
                  </p>
                ) : null}
                {itemTitle ? (
                  <h3 className="font-serif text-[1.2rem] leading-[1.55] font-semibold text-pretty break-words text-inv-ink sm:text-[1.3rem]">
                    {itemTitle}
                  </h3>
                ) : null}
                {description ? (
                  <p className="mt-1 text-base leading-[1.8] text-pretty break-words text-inv-muted">
                    {description}
                  </p>
                ) : null}
              </article>
            </Reveal>
          );
        })}
      </ol>
    </section>
  );
}
