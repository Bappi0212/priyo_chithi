import {
  CalendarPlus,
  Minus,
  Plus,
  Hourglass,
  MapPin,
  MessageCircleHeart,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { WaxSeal } from "@/components/brand";
import { WhatsAppIcon } from "@/components/icons";
import { AlponaCorners, AlponaDivider, LotusMotif } from "@/components/ornaments";
import { BRAND } from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  ENVELOPE_BODY,
  ENVELOPE_FLAP,
  ENVELOPE_POCKET,
  ENVELOPE_POCKET_EDGES,
  ENVELOPE_POCKET_SEAMS,
} from "./envelope-paths";
import { Reveal } from "./motion";
import { SectionHeading } from "./section-heading";

const TILE =
  "relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-gold-500/20 bg-linear-to-b from-maroon-900/70 to-maroon-950/60 p-6 sm:p-7";

export function Features() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="relative scroll-mt-16 overflow-hidden bg-maroon-950 py-20 text-ivory-100 sm:py-24 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(55%_40%_at_50%_0%,rgb(106_24_48/0.7),transparent)]"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-paper opacity-50 mix-blend-soft-light" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          id="features-title"
          tone="dark"
          kicker="Why Priyo Chithi"
          title={
            <>
              কাগজের চিঠির আবেগ,{" "}
              <span className="text-gold-foil">ওয়েবসাইটের সুবিধা</span>
            </>
          }
          lead="ছাপানো কার্ডের রুচি আর সৌন্দর্য পুরোটাই থাকে, সঙ্গে যোগ হয় ম্যাপ, কাউন্টডাউন আর অতিথিদের শুভেচ্ছা — সবই আপনার নিজের একটি লিংকে।"
        />

        <ul className="mt-14 grid gap-4 sm:gap-5 md:grid-cols-2 lg:mt-16 lg:grid-cols-6">
          <Reveal as="li" className="md:col-span-2 lg:col-span-3 lg:row-span-2">
            <EnvelopeTile />
          </Reveal>

          <Reveal as="li" delay={0.08} className="lg:col-span-3">
            <FeatureTile
              icon={<MedallionText>৩</MedallionText>}
              kicker="Every Ceremony"
              title="গায়ে হলুদ থেকে বৌভাত, এক চিঠিতে"
              text="প্রতিটি অনুষ্ঠানের তারিখ, সময় আর ভেন্যু আলাদা করে সাজানো থাকে — অতিথিরা এক পাতাতেই পুরো আয়োজন দেখে নেন।"
              aside={<EventRibbon />}
            />
          </Reveal>

          <Reveal as="li" delay={0.12} className="lg:col-span-3">
            <FeatureTile
              icon={<MedallionIcons icons={[MapPin, CalendarPlus]} />}
              kicker="Maps & Calendar"
              title="ম্যাপ আর ক্যালেন্ডার, এক চাপে"
              text="গুগল ম্যাপে সরাসরি ভেন্যুর পথ, আর এক চাপে ফোনের ক্যালেন্ডারে অনুষ্ঠানের তারিখ সেভ — যাতে দিনটি মনে থাকে।"
              footer={<ActionSample />}
            />
          </Reveal>

          <Reveal as="li" className="lg:col-span-2">
            <FeatureTile
              icon={<MedallionIcons icons={[Hourglass]} />}
              kicker="Live Countdown"
              title="লাইভ কাউন্টডাউন"
              text="অনুষ্ঠানের আর কত দিন, কত ঘণ্টা বাকি — বাংলা সংখ্যায় গুনে চলে প্রতি মুহূর্তে।"
              footer={<CountdownSample />}
            />
          </Reveal>

          <Reveal as="li" delay={0.08} className="lg:col-span-2">
            <FeatureTile
              icon={<MedallionIcons icons={[MessageCircleHeart]} />}
              kicker="Wishes & RSVP"
              title="শুভেচ্ছা ওয়াল ও RSVP"
              text="অতিথিরা জানিয়ে দেন আসছেন কি না, সঙ্গে কতজন — আর রেখে যান মনের কথা, যা সবাই একসঙ্গে পড়তে পারেন।"
              footer={<RsvpSample />}
            />
          </Reveal>

          <Reveal as="li" delay={0.16} className="md:col-span-2 lg:col-span-2">
            <FeatureTile
              icon={
                <Medallion>
                  <WhatsAppIcon size={24} />
                </Medallion>
              }
              kicker="Link Preview"
              title="হোয়াটসঅ্যাপে সুন্দর প্রিভিউ"
              text="লিংক পাঠালেই ছবি আর শিরোনামসহ একটি পরিপাটি প্রিভিউ কার্ড — হোয়াটসঅ্যাপ, মেসেঞ্জার বা ফেসবুকে।"
              footer={<PreviewSample />}
            />
          </Reveal>

          <Reveal as="li" className="md:col-span-2 lg:col-span-6">
            <div className={cn(TILE, "gap-5 sm:flex-row sm:items-center sm:gap-7")}>
              <Medallion size="lg">
                <Smartphone aria-hidden="true" className="size-7" strokeWidth={1.5} />
              </Medallion>
              <div className="flex-1">
                <Kicker>Mobile-first</Kicker>
                <h3 className="mt-2 font-serif text-xl leading-[1.5] font-semibold text-ivory-50 sm:text-2xl">
                  মোবাইলের জন্যই তৈরি, হালকা ও দ্রুত
                </h3>
                <p className="mt-2 max-w-3xl text-base leading-[1.8] text-ivory-200/80">
                  সাধারণ অ্যান্ড্রয়েড ফোন আর মোবাইল ডেটার কথা ভেবে হালকা করে বানানো। কোনো অ্যাপ নামাতে
                  হয় না — লিংকে চাপ দিলেই যেকোনো ব্রাউজারে খুলে যায়।
                </p>
              </div>
              <AlponaDivider
                variant="compact"
                size={120}
                className="hidden shrink-0 rotate-90 text-gold-400/50 lg:block"
              />
            </div>
          </Reveal>
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 * Tiles
 * ------------------------------------------------------------------ */

function Kicker({ children }: { children: ReactNode }) {
  return (
    <p
      lang="en"
      className="font-display text-[0.75rem] font-semibold tracking-[0.28em] text-gold-300/90 uppercase"
    >
      {children}
    </p>
  );
}

interface FeatureTileProps {
  icon: ReactNode;
  kicker: string;
  title: string;
  text: string;
  /** Illustration beside the copy (from `sm` up) or below it on phones. */
  aside?: ReactNode;
  /** Illustration under the copy. */
  footer?: ReactNode;
}

function FeatureTile({ icon, kicker, title, text, aside, footer }: FeatureTileProps) {
  return (
    <div className={TILE}>
      <div className={cn("flex flex-1 gap-6", aside ? "flex-col sm:flex-row" : "flex-col")}>
        <div className="flex flex-1 flex-col">
          <div className="flex items-center gap-4 sm:flex-col sm:items-start sm:gap-5">
            {icon}
            <Kicker>{kicker}</Kicker>
          </div>
          <div className="mt-4">
            <h3 className="mt-1 font-serif text-xl leading-[1.5] font-semibold text-ivory-50">
              {title}
            </h3>
            <p className="mt-2 text-base leading-[1.8] text-ivory-200/80">{text}</p>
          </div>
        </div>
        {aside}
      </div>
      {footer && <div className="mt-6 sm:mt-auto sm:pt-6">{footer}</div>}
    </div>
  );
}

function Medallion({ children, size = "md" }: { children: ReactNode; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full border border-gold-400/75 bg-maroon-950 text-gold-300 shadow-[inset_0_0_0_4px_#2d0811,inset_0_0_0_5px_rgb(226_194_117/0.35),0_10px_24px_-12px_rgb(0_0_0/0.6)]",
        size === "lg" ? "size-16" : "size-14",
      )}
    >
      {children}
    </span>
  );
}

function MedallionIcons({ icons }: { icons: LucideIcon[] }) {
  return (
    <Medallion>
      <span className="flex items-center gap-0.5">
        {icons.map((Icon, index) => (
          <Icon
            key={index}
            aria-hidden="true"
            strokeWidth={1.6}
            className={icons.length > 1 ? "size-[18px]" : "size-6"}
          />
        ))}
      </span>
    </Medallion>
  );
}

function MedallionText({ children }: { children: ReactNode }) {
  return (
    <Medallion>
      <span aria-hidden="true" className="font-serif text-2xl leading-[1.4] font-semibold">
        {children}
      </span>
    </Medallion>
  );
}

/* ------------------------------------------------------------------ *
 * Illustrations
 * ------------------------------------------------------------------ */

/** The signature tile: an opened envelope with its card drawn out, and the house seal. */
function EnvelopeTile() {
  return (
    <div className={cn(TILE, "items-center justify-between gap-8 text-center lg:p-10")}>
      <AlponaCorners variant="fine" size={84} inset={14} className="text-gold-400/35" />

      <div className="relative mt-4 flex flex-col items-center">
        <Kicker>Envelope Reveal</Kicker>
        <h3 className="mt-2 font-serif text-[1.65rem] leading-[1.45] font-semibold text-ivory-50 sm:text-3xl">
          খাম খোলার <span className="text-gold-foil">রোমাঞ্চ</span>
        </h3>
        <p className="mt-3 max-w-md text-base leading-[1.85] text-ivory-200/85 sm:text-[1.0625rem]">
          লিংকে চাপ দিলেই অতিথির সামনে সিলমোহর-আঁটা একটি খাম। আলতো ছোঁয়ায় খাম খুলে বেরিয়ে আসে
          নিমন্ত্রণপত্র — ঠিক হাতে পাওয়া চিঠির মতো।
        </p>
      </div>

      <div aria-hidden="true" className="relative w-full max-w-[19rem] pt-[38%] pb-6 sm:max-w-[22rem]">
        <div className="relative aspect-[10/7] drop-shadow-[0_24px_28px_rgb(10_2_4/0.55)]">
          {/* Open flap, folded up behind the card. */}
          <svg
            viewBox="0 0 400 280"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full origin-top -scale-y-100"
          >
            <path d={ENVELOPE_FLAP} fill="#3A0B17" />
            <path d={ENVELOPE_FLAP} fill="none" stroke="#E2C275" strokeOpacity="0.45" strokeWidth="1.2" />
          </svg>
          <svg viewBox="0 0 400 280" preserveAspectRatio="none" className="absolute inset-0 size-full">
            <path d={ENVELOPE_BODY} fill="#2D0811" />
          </svg>

          <div className="absolute inset-x-[8%] top-[5%] flex h-[90%] -translate-y-[36%] flex-col items-center rounded-[6px] bg-ivory-50 bg-paper px-3 pt-[6%] text-center">
            <span className="absolute inset-[6px] rounded-[3px] border border-gold-500/55" />
            <LotusMotif size={24} className="text-gold-600" />
            <span className="mt-1 font-serif text-[1.1rem] leading-[1.5] font-semibold text-maroon-900">
              শুভ বিবাহ
            </span>
            <AlponaDivider variant="compact" size={84} className="text-gold-500" />
            <span className="mt-0.5 text-[0.72rem] leading-[1.7] text-ink-600">আপনি সাদর আমন্ত্রিত</span>
          </div>

          <svg viewBox="0 0 400 280" preserveAspectRatio="none" className="absolute inset-0 size-full">
            <path d={ENVELOPE_POCKET} fill="#5E1529" />
            <path d={ENVELOPE_POCKET_SEAMS} fill="none" stroke="#2D0811" strokeOpacity="0.55" strokeWidth="2" />
            <path d={ENVELOPE_POCKET_EDGES} fill="none" stroke="#E2C275" strokeOpacity="0.45" strokeWidth="1" />
          </svg>

          <div className="absolute -right-3 -bottom-5 rotate-[-14deg]">
            <WaxSeal tone="brand" size={70} shimmer>
              প্রি
            </WaxSeal>
          </div>
        </div>
      </div>
    </div>
  );
}

const EVENTS = ["গায়ে হলুদ", "শুভ বিবাহ", "বৌভাত"] as const;

function EventRibbon() {
  return (
    <ol
      aria-label="একটি বিয়ের তিনটি অনুষ্ঠান"
      className="relative flex shrink-0 flex-row justify-between gap-2 border-t border-gold-500/20 pt-5 sm:w-36 sm:flex-col sm:justify-center sm:gap-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6"
    >
      {EVENTS.map((event, index) => (
        <li key={event} className="flex items-center gap-2.5 text-[15px] text-ivory-100">
          <span
            aria-hidden="true"
            className={cn(
              "size-2.5 shrink-0 rotate-45 border border-gold-300",
              index === 1 ? "bg-gold-300" : "bg-transparent",
            )}
          />
          {event}
        </li>
      ))}
    </ol>
  );
}

/** The two buttons every event card carries on a real page. */
function ActionSample() {
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-2.5">
      <span className="inline-flex items-center gap-2 rounded-full bg-gold-300 px-4 py-2 text-[14px] font-semibold text-maroon-950">
        <MapPin className="size-4" strokeWidth={2} />
        Google Maps-এ দেখুন
      </span>
      <span className="inline-flex items-center gap-2 rounded-full border border-gold-300/60 px-4 py-2 text-[14px] font-semibold text-gold-200">
        <CalendarPlus className="size-4" strokeWidth={2} />
        Calendar-এ সেভ করুন
      </span>
    </div>
  );
}

/** A miniature of the guest's RSVP choice and party size. */
function RsvpSample() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-2 text-center text-[13px] leading-[1.6] font-semibold">
        <span className="rounded-xl bg-gold-300 px-2 py-2 text-maroon-950">উপস্থিত থাকব</span>
        <span className="rounded-xl border border-gold-500/30 px-2 py-2 text-ivory-200/70">থাকতে পারব না</span>
      </div>
      <div className="flex items-center justify-between rounded-xl border border-gold-500/25 bg-maroon-950/70 px-3 py-1.5 text-[13px] text-ivory-200/80">
        কতজন আসছেন
        <span className="flex items-center gap-3 text-gold-200">
          <Minus className="size-3.5" />
          <span className="font-serif text-base leading-[1.5] font-semibold">৩</span>
          <Plus className="size-3.5" />
        </span>
      </div>
    </div>
  );
}

const COUNTDOWN = [
  { value: "১২", unit: "দিন" },
  { value: "০৮", unit: "ঘণ্টা" },
  { value: "৩৫", unit: "মিনিট" },
  { value: "২০", unit: "সেকেন্ড" },
] as const;

function CountdownSample() {
  return (
    <div aria-hidden="true" className="grid grid-cols-4 gap-2">
      {COUNTDOWN.map((part) => (
        <div
          key={part.unit}
          className="flex flex-col items-center rounded-xl border border-gold-500/25 bg-maroon-950/70 py-2"
        >
          <span className="font-serif text-xl leading-[1.4] font-semibold text-gold-200">{part.value}</span>
          <span className="text-[12px] leading-[1.6] text-ivory-200/70">{part.unit}</span>
        </div>
      ))}
    </div>
  );
}

function PreviewSample() {
  return (
    <div aria-hidden="true" className="ml-auto max-w-[17rem] rounded-2xl rounded-tr-sm bg-[#005c4b] p-1.5 shadow-card">
      <div className="flex items-stretch gap-2.5 overflow-hidden rounded-xl bg-[#0b3d33]">
        <div className="grid w-16 shrink-0 place-items-center bg-linear-to-b from-maroon-800 to-maroon-950">
          <WaxSeal tone="brand" size={34}>
            প্রি
          </WaxSeal>
        </div>
        <div className="min-w-0 py-2 pr-2">
          <p className="truncate font-serif text-[13px] leading-[1.6] font-semibold text-white">
            শুভ বিবাহের নিমন্ত্রণ
          </p>
          <p className="truncate text-[12px] leading-[1.6] text-white/70">চিঠিটি খুলে বিস্তারিত দেখুন</p>
          <p lang="en" className="truncate text-[11px] leading-[1.6] text-white/55">
            {BRAND.domain}
          </p>
        </div>
      </div>
    </div>
  );
}
