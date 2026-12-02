import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ThemeOrnament } from "@/components/ornaments";
import { Skeleton, SmartImage, buttonClasses } from "@/components/ui";
import { BRAND } from "@/lib/constants";
import { getShowcaseInvitations } from "@/lib/data/public";
import { getAgeLabel, getDisplayName, TYPE_LABELS } from "@/lib/invitation";
import { resolveTheme, themeStyle } from "@/lib/themes";
import type { InvitationType, PublicInvitation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Reveal } from "./motion";
import { SectionHeading } from "./section-heading";

/** What a guest experiences on each kind of page — only what the pages really do. */
const EXPERIENCE: Record<InvitationType, string> = {
  wedding:
    "সিলমোহর-আঁটা খাম খুলে নিমন্ত্রণপত্র, অনুষ্ঠানের সময়সূচি ও ম্যাপ, লাইভ কাউন্টডাউন আর শুভেচ্ছা ওয়াল।",
  birthday_invite:
    "কনফেটি-ঝরা খাম, পার্টির মজার আয়োজনের তালিকা, কাউন্টডাউন, ম্যাপ আর উপস্থিতি জানানোর ব্যবস্থা।",
  birthday_wish:
    "খাম খুললেই মনের কথায় লেখা চিঠি, স্মৃতির পোলারয়েড ছবি আর মোমবাতি নিভিয়ে একটি সারপ্রাইজ নোট।",
};

const FRAME =
  "relative block rounded-[2.4rem] bg-linear-to-b from-ink-700 to-ink-900 p-[7px] shadow-luxe ring-1 ring-gold-500/35";
const CARD_WIDTH = "w-[80%] max-w-[20rem] shrink-0 snap-center md:w-auto md:max-w-none";

export function Showcase() {
  return (
    <section
      id="demo"
      aria-labelledby="demo-title"
      className="relative scroll-mt-16 overflow-hidden bg-ivory-100 bg-paper py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          id="demo-title"
          kicker="Live Showcase"
          title="খুলে দেখুন, কেমন হবে আপনার চিঠি"
          lead="নিচের পেজগুলো সত্যিকারের, লাইভ — অতিথিরা যেভাবে দেখবেন, ঠিক সেভাবেই। খাম খোলা থেকে শুভেচ্ছা লেখা পর্যন্ত সবকিছু নিজে ছুঁয়ে দেখুন।"
        />
      </div>

      <Suspense fallback={<ShowcaseSkeleton />}>
        <ShowcaseCards />
      </Suspense>
    </section>
  );
}

async function ShowcaseCards() {
  const invitations = await getShowcaseInvitations();

  if (invitations.length === 0) {
    return (
      <p className="mx-auto mt-12 max-w-md px-4 text-center text-base leading-[1.85] text-ink-600">
        ডেমো পেজগুলো এই মুহূর্তে দেখানো যাচ্ছে না। একটু পরে পাতাটি আবার খুলে দেখুন।
      </p>
    );
  }

  return (
    <>
      <ul
        className={cn(
          "mx-auto mt-12 flex max-w-6xl snap-x snap-mandatory gap-5 overflow-x-auto px-[10%] pt-4 pb-10 scrollbar-none sm:mt-14 md:grid md:gap-6 md:overflow-visible md:px-6 lg:gap-10 lg:px-8",
          invitations.length === 3 && "md:grid-cols-3",
          invitations.length === 2 && "md:mx-auto md:max-w-3xl md:grid-cols-2",
          invitations.length === 1 && "md:mx-auto md:max-w-sm md:grid-cols-1",
        )}
      >
        {invitations.map((invitation, index) => (
          <Reveal key={invitation.id} as="li" delay={index * 0.1} className={CARD_WIDTH}>
            <ShowcaseCard invitation={invitation} />
          </Reveal>
        ))}
      </ul>
      {invitations.length > 1 && (
        <p aria-hidden="true" className="-mt-4 text-center text-[15px] text-ink-500 md:hidden">
          পাশে সরিয়ে বাকি ডেমোগুলো দেখুন
        </p>
      )}
    </>
  );
}

function ShowcaseCard({ invitation }: { invitation: PublicInvitation }) {
  const theme = resolveTheme(invitation.theme, invitation.type);
  const label = TYPE_LABELS[invitation.type];
  const name = getDisplayName(invitation);
  const detail = getDetailLine(invitation);
  const cover = invitation.content.cover;

  return (
    <article className="group relative flex h-full flex-col">
      {/* The whole phone is a pointer/touch shortcut to the same page as the button below. */}
      <Link href={`/${invitation.slug}`} prefetch={false} tabIndex={-1} aria-hidden="true" className={cn(FRAME, "flex flex-1 flex-col")}>
        <div
          style={themeStyle(theme)}
          className="relative flex flex-1 flex-col overflow-hidden rounded-[2rem] bg-inv-base text-inv-ink"
        >
          {/* Address bar: the page lives at its own short link. */}
          <div className="flex items-center justify-center bg-inv-base-2 px-4 pt-3 pb-2.5">
            <span
              lang="en"
              className="max-w-full truncate rounded-full border border-inv-line bg-inv-surface px-3 py-1 font-sans text-[11px] leading-normal text-inv-muted"
            >
              {BRAND.domain}/{invitation.slug}
            </span>
          </div>

          <div className="relative aspect-[4/4.4] overflow-hidden bg-inv-base-2">
            <SmartImage
              src={cover?.url}
              alt={cover?.caption || name}
              fill
              sizes="(min-width: 1024px) 320px, (min-width: 768px) 30vw, 80vw"
              className="object-cover transition-transform duration-700 ease-luxe group-hover:scale-[1.03] motion-reduce:transition-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-inv-base to-transparent"
            />
          </div>

          <div className="relative flex flex-col items-center px-5 pt-1 pb-6 text-center">
            <p className="text-[15px] font-semibold text-inv-primary">{label.bn}</p>
            <h3 className="mt-1 font-serif text-[1.6rem] leading-[1.45] font-semibold text-inv-ink">
              {name}
            </h3>
            {detail && <p className="text-[15px] leading-[1.7] text-inv-muted">{detail}</p>}
            <ThemeOrnament
              ornament={theme.ornament}
              tone={theme.tone}
              placement="divider"
              className="my-3 max-w-[11rem]"
            />
            <p className="text-[15px] leading-[1.75] text-inv-muted">
              {EXPERIENCE[invitation.type]}
            </p>
          </div>
        </div>
      </Link>

      <div className="mt-5 flex flex-col items-center gap-3">
        <p lang="en" className="font-display text-sm font-semibold tracking-[0.22em] text-gold-700 uppercase">
          {theme.name_en} theme
        </p>
        <Link
          href={`/${invitation.slug}`}
          prefetch={false}
          className={buttonClasses({ variant: "primary", size: "md", fullWidth: true })}
        >
          লাইভ ডেমো দেখুন
          <ArrowUpRight aria-hidden="true" className="size-[18px]" />
        </Link>
      </div>
    </article>
  );
}

/** A second line under the name: the age, the events or the relation line. */
function getDetailLine(invitation: PublicInvitation): string {
  const { content } = invitation;
  if (invitation.type === "birthday_invite") return getAgeLabel(content.birthday);
  if (invitation.type === "birthday_wish") return content.wish.relation_line.trim();
  return content.events
    .map((event) => event.title.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(" · ");
}

function ShowcaseSkeleton() {
  return (
    <div
      role="status"
      aria-label="ডেমো লোড হচ্ছে"
      className="mx-auto mt-12 flex max-w-6xl gap-5 overflow-hidden px-[10%] pt-4 pb-10 sm:mt-14 md:grid md:grid-cols-3 md:gap-6 md:px-6 lg:gap-10 lg:px-8"
    >
      {[0, 1, 2].map((key) => (
        <div key={key} className={CARD_WIDTH}>
          <div className={FRAME}>
            <div className="flex flex-col items-center gap-3 rounded-[2rem] bg-ivory-50 pb-8">
              <Skeleton className="aspect-[4/4.4] w-full rounded-none rounded-t-[2rem]" />
              <Skeleton className="mt-2 h-4 w-24" />
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-4 w-52" />
              <Skeleton className="h-4 w-44" />
            </div>
          </div>
          <Skeleton className="mt-5 h-12 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}
