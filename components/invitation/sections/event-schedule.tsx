import { Phone } from "lucide-react";
import { useId, type ReactNode } from "react";
import type { ExperienceMode } from "@/components/invitation/types";
import { getSortedEvents } from "@/lib/invitation";
import { resolveTheme, type OrnamentStyle } from "@/lib/themes";
import type { PublicInvitation } from "@/lib/types";
import { cn, telLink } from "@/lib/utils";
import { EventCard } from "./event-card";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";
import { formatPhoneBn, legiblePrimaryStyle } from "./utils";

export type EventScheduleVariant = "cards" | "timeline";

export interface EventScheduleProps {
  invitation: PublicInvitation;
  mode: ExperienceMode;
  pageUrl: string;
  variant?: EventScheduleVariant;
  title?: ReactNode;
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  /** Divider ornament under the heading. Defaults to the theme's; `false` hides it. */
  ornament?: OrnamentStyle | false;
  /** Hide the "contact" line even when a phone number is set. */
  hideContact?: boolean;
  className?: string;
}

const DEFAULT_COPY = {
  wedding: {
    eyebrow: "The Celebrations",
    title: "অনুষ্ঠানসূচি",
    subtitle: "প্রতিটি আয়োজনে আপনার উপস্থিতি আমাদের আনন্দকে পূর্ণ করবে।",
  },
  birthday_invite: {
    eyebrow: "Save the Date",
    title: "কবে, কখন, কোথায়",
    subtitle: "আনন্দের দিনটিতে আপনাকে পাশে পেতে চাই।",
  },
  birthday_wish: {
    eyebrow: "Save the Date",
    title: "অনুষ্ঠানসূচি",
    subtitle: "",
  },
} as const;

/**
 * The event schedule: every event (sorted by date) as stationery cards or
 * along a timeline rail, with the main event subtly emphasised and an
 * optional contact line.
 */
export function EventSchedule({
  invitation,
  mode,
  pageUrl,
  variant = "cards",
  title,
  eyebrow,
  subtitle,
  ornament,
  hideContact = false,
  className,
}: EventScheduleProps) {
  const headingId = useId();
  const theme = resolveTheme(invitation.theme, invitation.type);
  const events = getSortedEvents(invitation.content.events);
  if (events.length === 0) return null;

  const copy = DEFAULT_COPY[invitation.type];
  const emphasise = events.length > 1;
  const phone = invitation.content.contact_phone.trim();
  const phoneHref = hideContact ? null : telLink(phone);

  return (
    <section aria-labelledby={headingId} className={cn("w-full", className)}>
      <SectionHeading
        id={headingId}
        eyebrow={eyebrow ?? copy.eyebrow}
        title={title ?? copy.title}
        subtitle={subtitle ?? (copy.subtitle || undefined)}
        ornament={ornament ?? theme.ornament}
        tone={theme.tone}
      />

      <div style={legiblePrimaryStyle(theme)}>
        {variant === "timeline" ? (
          <ol className="relative mx-auto mt-10 max-w-xl">
            <span
              aria-hidden="true"
              className="absolute start-[0.6875rem] top-3 bottom-3 w-px bg-linear-to-b from-inv-accent/70 via-inv-line to-transparent"
            />
            {events.map((event, index) => {
              const main = emphasise && event.is_main;
              return (
                <Reveal as="li" key={event.id} delay={index * 0.08} className="relative ps-10 pb-10 last:pb-0">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute start-0 top-2 grid size-6 place-items-center rounded-full border bg-inv-base",
                      main ? "border-inv-accent" : "border-inv-line",
                    )}
                  >
                    <span className={cn("rounded-full", main ? "size-3 bg-inv-accent" : "size-2 bg-inv-accent/70")} />
                  </span>
                  <EventCard
                    event={event}
                    index={index}
                    invitation={invitation}
                    mode={mode}
                    pageUrl={pageUrl}
                    emphasis={main}
                    variant="timeline"
                  />
                </Reveal>
              );
            })}
          </ol>
        ) : (
          <ol
            className={cn(
              "mx-auto mt-10 grid gap-5",
              events.length > 1 ? "max-w-xl lg:max-w-5xl lg:grid-cols-2" : "max-w-xl",
              events.length === 3 && "lg:max-w-6xl lg:grid-cols-3",
            )}
          >
            {events.map((event, index) => (
              <Reveal as="li" key={event.id} delay={index * 0.08} className="flex">
                <EventCard
                  event={event}
                  index={index}
                  invitation={invitation}
                  mode={mode}
                  pageUrl={pageUrl}
                  emphasis={emphasise && event.is_main}
                  className="w-full"
                />
              </Reveal>
            ))}
          </ol>
        )}

        {phoneHref ? (
          <Reveal className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-1 text-center">
            <p className="text-[15px] leading-[1.7] text-inv-muted">যেকোনো প্রয়োজনে যোগাযোগ করুন</p>
            <a
              href={phoneHref}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-inv-line px-5 font-serif text-lg leading-[1.6] font-semibold text-inv-primary transition-colors hover:border-inv-accent hover:bg-inv-primary/5 focus-visible:outline-inv-accent"
            >
              <Phone aria-hidden="true" className="size-4 text-inv-accent" />
              <span>{formatPhoneBn(phone)}</span>
            </a>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
