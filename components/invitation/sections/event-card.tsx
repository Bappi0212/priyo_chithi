import {
  CalendarDays,
  CalendarPlus,
  Clock,
  ExternalLink,
  MapPin,
  Shirt,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink, buttonClasses } from "@/components/ui";
import type { ExperienceMode } from "@/components/invitation/types";
import { formatBanglaCalendarDate, formatBnDateLong, formatBnTime } from "@/lib/bn";
import type { EventItem, PublicInvitation } from "@/lib/types";
import { cn, getMapsUrl } from "@/lib/utils";
import { getGoogleCalendarUrl, getIcsUrl } from "./utils";

export interface EventCardProps {
  event: EventItem;
  /** Position in the sorted schedule (0-based). */
  index: number;
  invitation: PublicInvitation;
  mode: ExperienceMode;
  /** Absolute page URL, added to the Google Calendar details. */
  pageUrl: string;
  /** Emphasise as the main event. Defaults to `event.is_main` when the schedule has several events. */
  emphasis?: boolean;
  /** `card`: a framed stationery card. `timeline`: unframed, for a timeline rail. */
  variant?: "card" | "timeline";
  /** Heading level for the event title. Defaults to `h3`. */
  headingAs?: "h3" | "h4";
  className?: string;
}

function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden="true"
        className="mt-[0.2rem] grid size-8 shrink-0 place-items-center rounded-full bg-inv-accent-soft/25 text-inv-accent [&>svg]:size-4"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1 leading-[1.75]">{children}</div>
    </li>
  );
}

/**
 * One event of the schedule: title, Bengali date (with the Bangla calendar
 * date as a quiet second line), time, venue, dress code and note, plus
 * Maps and calendar actions.
 */
export function EventCard({
  event,
  index,
  invitation,
  mode,
  pageUrl,
  emphasis,
  variant = "card",
  headingAs: Heading = "h3",
  className,
}: EventCardProps) {
  const isMain = emphasis ?? event.is_main;
  const title = event.title.trim() || `আয়োজন ${index + 1}`;
  const longDate = formatBnDateLong(event.date);
  const banglaDate = formatBanglaCalendarDate(event.date);
  const time = formatBnTime(event.time);
  const venue = event.venue.trim();
  const address = event.address.trim();
  const dressCode = event.dress_code.trim();
  const note = event.note.trim();

  const mapsUrl = getMapsUrl(event);
  const icsUrl = mode === "live" ? getIcsUrl(invitation.slug, event) : null;
  const googleUrl = getGoogleCalendarUrl(event, invitation, pageUrl);
  const isCard = variant === "card";

  return (
    <article
      className={cn(
        "@container relative min-w-0",
        isCard &&
          "rounded-[1.75rem] border bg-inv-surface px-5 pt-7 pb-6 shadow-[0_18px_40px_-32px_color-mix(in_oklab,var(--inv-primary-deep)_55%,transparent)] sm:px-7",
        isCard && (isMain ? "border-inv-accent/70" : "border-inv-line"),
        className,
      )}
    >
      {isCard ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-1.5 rounded-[1.45rem] border",
            isMain ? "border-inv-accent/35" : "border-inv-line/50",
          )}
        />
      ) : null}

      <header className={cn("relative", isCard ? "text-center" : "text-start")}>
        {isMain ? (
          <p
            className={cn(
              "mb-2 inline-flex items-center gap-1.5 rounded-full bg-inv-primary px-3 py-0.5 text-[15px] leading-[1.7] font-medium text-inv-on-primary",
            )}
          >
            <Sparkles aria-hidden="true" className="size-3.5" />
            মূল আয়োজন
          </p>
        ) : null}
        <Heading
          className={cn(
            "font-serif leading-[1.5] font-semibold text-balance text-inv-ink",
            isCard ? "text-[1.45rem]" : "text-[1.3rem]",
          )}
        >
          {title}
        </Heading>
        {isCard ? (
          <span
            aria-hidden="true"
            className="mx-auto mt-3 block h-px w-20 bg-linear-to-r from-transparent via-inv-accent to-transparent"
          />
        ) : null}
      </header>

      <ul className={cn("relative space-y-3.5 text-base text-inv-ink", isCard ? "mt-5" : "mt-3")}>
        {longDate ? (
          <Detail icon={<CalendarDays />}>
            <p className="font-medium">{longDate}</p>
            {banglaDate ? <p className="text-[15px] text-inv-muted">{banglaDate}</p> : null}
          </Detail>
        ) : (
          <Detail icon={<CalendarDays />}>
            <p className="text-inv-muted">তারিখ শিগগিরই জানানো হবে</p>
          </Detail>
        )}
        {time ? (
          <Detail icon={<Clock />}>
            <p className="font-medium">{time}</p>
          </Detail>
        ) : null}
        {venue || address ? (
          <Detail icon={<MapPin />}>
            {venue ? <p className="font-semibold">{venue}</p> : null}
            {address ? <p className="text-[15px] text-inv-muted">{address}</p> : null}
          </Detail>
        ) : null}
        {dressCode ? (
          <Detail icon={<Shirt />}>
            <p>
              <span className="text-inv-muted">পোশাক: </span>
              {dressCode}
            </p>
          </Detail>
        ) : null}
      </ul>

      {note ? (
        <p
          className={cn(
            "relative mt-4 rounded-2xl bg-inv-base-2/70 px-4 py-3 text-[15px] leading-[1.8] text-inv-ink",
            isCard && "text-center",
          )}
        >
          {note}
        </p>
      ) : null}

      <div className={cn("relative mt-5 flex flex-col gap-2.5 @md:flex-row", isCard && "@md:justify-center")}>
        {mapsUrl ? (
          <ButtonLink
            href={mapsUrl}
            newTab
            tone="inv"
            variant={isMain ? "primary" : "secondary"}
            size="sm"
            leftIcon={<MapPin />}
            className="@md:flex-1"
            aria-label={`${title} — Google Maps-এ দেখুন (নতুন ট্যাবে খুলবে)`}
          >
            Google Maps-এ দেখুন
          </ButtonLink>
        ) : null}
        {icsUrl ? (
          <a
            href={icsUrl}
            download
            className={buttonClasses({ tone: "inv", variant: "secondary", size: "sm" }, "@md:flex-1")}
            aria-label={`${title} — Calendar-এ সেভ করুন`}
          >
            <CalendarPlus aria-hidden="true" className="size-[1.2em] shrink-0" />
            <span>Calendar-এ সেভ করুন</span>
          </a>
        ) : (
          <ButtonLink
            href="#"
            disabled
            tone="inv"
            variant="secondary"
            size="sm"
            leftIcon={<CalendarPlus />}
            className="@md:flex-1"
            title={mode === "preview" ? "প্রিভিউতে ক্যালেন্ডার ফাইল নামানো যায় না" : "তারিখ ঠিক হলে সেভ করা যাবে"}
          >
            Calendar-এ সেভ করুন
          </ButtonLink>
        )}
      </div>

      {googleUrl ? (
        <p className={cn("relative mt-2", isCard && "text-center")}>
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[15px] leading-[1.6] text-inv-muted underline decoration-inv-line underline-offset-4 transition-colors hover:text-inv-primary hover:decoration-inv-accent focus-visible:outline-inv-accent"
          >
            <span>Google Calendar-এ যোগ করুন</span>
            <ExternalLink aria-hidden="true" className="size-3.5" />
            <span className="sr-only">(নতুন ট্যাবে খুলবে)</span>
          </a>
        </p>
      ) : null}
    </article>
  );
}
