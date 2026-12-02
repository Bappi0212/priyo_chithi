import { Check } from "lucide-react";
import { Suspense } from "react";
import { WaxSeal } from "@/components/brand";
import { WhatsAppIcon } from "@/components/icons";
import { AlponaCorners, LotusMotif } from "@/components/ornaments";
import { Skeleton, buttonClasses } from "@/components/ui";
import { formatTaka } from "@/lib/bn";
import { PACKAGES, type PackageDefinition } from "@/lib/constants";
import { getSiteSettings } from "@/lib/data/public";
import type { SiteSettings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { buildOrderMessage, buildWhatsAppLink } from "@/lib/whatsapp";
import { Reveal } from "./motion";
import { SectionHeading } from "./section-heading";

export function Pricing() {
  return (
    <section
      id="pricing"
      aria-labelledby="pricing-title"
      className="relative scroll-mt-16 overflow-hidden bg-ivory-200 bg-paper py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          id="pricing-title"
          kicker="Packages"
          title="আপনার আয়োজনের মাপে প্যাকেজ"
          lead="প্রতিটি প্যাকেজেই থাকছে নিজস্ব লিংক, মোবাইলে সুন্দর করে সাজানো পেজ আর হোয়াটসঅ্যাপে শেয়ারের সুবিধা।"
        />

        <Suspense fallback={<PricingGrid settings={null} />}>
          <PricingWithSettings />
        </Suspense>
      </div>
    </section>
  );
}

async function PricingWithSettings() {
  const settings = await getSiteSettings();
  return <PricingGrid settings={settings} />;
}

/** With `settings === null` (storage momentarily unreachable) prices and buttons show as placeholders. */
function PricingGrid({ settings }: { settings: SiteSettings | null }) {
  return (
    <ul className="mt-14 grid items-stretch gap-8 sm:mt-16 md:gap-6 md:grid-cols-2 xl:grid-cols-4 xl:gap-5">
      {PACKAGES.map((pkg, index) => (
        <Reveal
          key={pkg.id}
          as="li"
          delay={index * 0.08}
          className={cn(pkg.featured && "xl:-my-4")}
        >
          <PackageCard pkg={pkg} settings={settings} />
        </Reveal>
      ))}
    </ul>
  );
}

function PackageCard({ pkg, settings }: { pkg: PackageDefinition; settings: SiteSettings | null }) {
  const featured = pkg.featured;
  const price = settings ? formatTaka(settings.prices[pkg.id] ?? pkg.default_price) : null;
  const href =
    settings && price
      ? buildWhatsAppLink(buildOrderMessage(pkg.name_bn, price), settings.whatsapp_number)
      : null;

  return (
    <article
      aria-labelledby={`package-${pkg.id}`}
      className={cn(
        "relative flex h-full flex-col rounded-[1.75rem] p-6 sm:p-7",
        featured
          ? "bg-linear-to-b from-maroon-800 via-maroon-900 to-maroon-950 text-ivory-100 shadow-luxe ring-1 ring-gold-400/60"
          : "border border-gold-500/30 bg-ivory-50 text-ink-900 shadow-card",
      )}
    >
      {featured && (
        <>
          <AlponaCorners variant="fine" size={52} inset={10} className="text-gold-300/35" />
          <div className="absolute -top-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-gold-300/70 bg-maroon-950 py-1 pr-4 pl-1.5 shadow-gold">
            <WaxSeal tone="brand" size={26}>
              <LotusMotif size={13} />
            </WaxSeal>
            <span className="text-[14px] leading-[1.6] font-semibold whitespace-nowrap text-gold-200">পূর্ণাঙ্গ রাজকীয় আয়োজন</span>
          </div>
        </>
      )}

      <div className={cn("relative", featured && "pt-8")}>
        <p
          lang="en"
          className={cn(
            "font-display text-[0.75rem] font-semibold tracking-[0.2em] uppercase",
            featured ? "text-gold-300" : "text-gold-700",
          )}
        >
          {pkg.name_en}
        </p>
        <h3
          id={`package-${pkg.id}`}
          className={cn(
            "mt-1 font-serif text-[1.3rem] leading-[1.5] font-semibold",
            featured ? "text-ivory-50" : "text-maroon-900",
          )}
        >
          {pkg.name_bn}
        </h3>
        <p className={cn("mt-2 text-[15px] leading-[1.75]", featured ? "text-ivory-200/85" : "text-ink-600")}>
          {pkg.blurb_bn}
        </p>
      </div>

      <div
        className={cn(
          "relative mt-6 border-y py-5",
          featured ? "border-gold-300/25" : "border-gold-500/25",
        )}
      >
        {price ? (
          <p
            className={cn(
              "font-serif text-[2.6rem] leading-[1.35] font-semibold",
              featured ? "text-gold-foil" : "text-maroon-900",
            )}
          >
            {price}
          </p>
        ) : (
          <Skeleton className="my-2 h-11 w-32" />
        )}
      </div>

      <ul className="relative mt-5 flex flex-1 flex-col gap-3">
        {pkg.features_bn.map((feature) => (
          <li
            key={feature}
            className={cn("flex gap-3 text-[15px] leading-[1.7]", featured ? "text-ivory-100" : "text-ink-700")}
          >
            <span
              aria-hidden="true"
              className={cn(
                "mt-[3px] grid size-5 shrink-0 place-items-center rounded-full border",
                featured ? "border-gold-300/70 text-gold-300" : "border-gold-500/70 text-gold-600",
              )}
            >
              <Check className="size-3" strokeWidth={3} />
            </span>
            {feature}
          </li>
        ))}
      </ul>

      <div className="relative mt-7">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${pkg.name_bn} — WhatsApp-এ অর্ডার করুন`}
            className={buttonClasses({ variant: featured ? "gold" : "primary", size: "md", fullWidth: true })}
          >
            <WhatsAppIcon size={20} />
            WhatsApp-এ অর্ডার করুন
          </a>
        ) : (
          <span
            aria-disabled="true"
            className={buttonClasses({ variant: featured ? "gold" : "primary", size: "md", fullWidth: true })}
          >
            <WhatsAppIcon size={20} />
            WhatsApp-এ অর্ডার করুন
          </span>
        )}
      </div>
    </article>
  );
}
