import { ArrowDown } from "lucide-react";
import type { CSSProperties } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { AlponaCorner, JamdaniBorder } from "@/components/ornaments";
import { buttonClasses } from "@/components/ui";
import { BRAND } from "@/lib/constants";
import { HeroEnvelope } from "./hero-envelope";
import { EnquiryLink } from "./whatsapp-cta";

const FACTS = ["কোনো অ্যাপ লাগে না", "হোয়াটসঅ্যাপ ও মেসেঞ্জারে খোলে", "পুরোটাই বাংলায়"] as const;

/** Staggered CSS entrance — runs before hydration, skipped with reduced motion. */
function rise(step: number): CSSProperties {
  return { animationDelay: `${0.08 + step * 0.09}s` };
}
const RISE = "motion-safe:animate-rise";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-maroon-950 text-ivory-100"
    >
      {/* Velvet ground: two soft pools of maroon light and the paper grain. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(70%_55%_at_80%_38%,#6a1830_0%,transparent_70%),radial-gradient(60%_50%_at_10%_90%,#4a0e1c_0%,transparent_75%)]"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper opacity-60 mix-blend-soft-light" />
      <AlponaCorner
        size={120}
        className="pointer-events-none absolute top-3 left-2 -z-10 text-gold-300/20 sm:size-48 lg:top-6 lg:left-6"
      />
      <AlponaCorner
        size={150}
        className="pointer-events-none absolute right-2 bottom-8 -z-10 -scale-100 text-gold-300/20 sm:size-48 lg:right-6"
      />

      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pt-10 pb-14 sm:px-6 sm:pt-16 lg:grid-cols-[1.08fr_1fr] lg:gap-12 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <p
            lang="en"
            className={`${RISE} flex items-center gap-3 font-display text-[0.75rem] font-semibold tracking-[0.26em] text-gold-300 uppercase sm:text-[0.8rem] sm:tracking-[0.34em]`}
            style={rise(0)}
          >
            <span aria-hidden="true" className="h-px w-6 bg-gold-300/60 sm:w-8" />
            Digital Invitation Atelier
          </p>

          <h1
            id="hero-title"
            className={`${RISE} mt-5 font-serif text-[2.35rem] leading-[1.42] font-semibold sm:text-5xl sm:leading-[1.38] lg:text-[3.6rem]`}
            style={rise(1)}
          >
            <span className="block text-ivory-50">প্রিয়জনের কাছে</span>
            <span className="block text-ivory-50">পৌঁছে যাক</span>
            <span className="text-gold-foil block">ভালোবাসার চিঠি</span>
          </h1>

          <p
            className={`${RISE} mt-5 max-w-xl text-[1.0625rem] leading-[1.85] text-ivory-200/90 sm:text-lg`}
            style={rise(2)}
          >
            <strong className="font-semibold text-gold-200">{BRAND.name_bn}</strong> —{" "}
            {BRAND.tagline_bn}
          </p>
          <p
            lang="en"
            className={`${RISE} mt-2 max-w-md font-display text-lg leading-snug text-ivory-200/70 italic`}
            style={rise(3)}
          >
            {BRAND.tagline_en}.
          </p>

          <div
            className={`${RISE} mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row`}
            style={rise(4)}
          >
            <a href="#demo" className={buttonClasses({ variant: "gold", size: "lg" }, "sm:min-w-44")}>
              ডেমো দেখুন
              <ArrowDown aria-hidden="true" className="size-5" />
            </a>
            <EnquiryLink
              className={buttonClasses(
                { variant: "ghost", size: "lg" },
                "border border-gold-300/45 bg-ivory-50/[0.04] text-ivory-50! hover:border-gold-300/80 hover:bg-ivory-50/10! active:bg-ivory-50/15!",
              )}
            >
              <WhatsAppIcon size={22} className="text-[#25D366]" />
              WhatsApp-এ অর্ডার করুন
            </EnquiryLink>
          </div>

          <ul
            className={`${RISE} mt-7 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[15px] text-ivory-200/75 lg:justify-start`}
            style={rise(5)}
          >
            {FACTS.map((fact) => (
              <li key={fact} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-1.5 rotate-45 bg-gold-400" />
                {fact}
              </li>
            ))}
          </ul>
        </div>

        <div className={`${RISE} lg:pt-4`} style={rise(3)}>
          <HeroEnvelope />
        </div>
      </div>

      <JamdaniBorder height={18} className="text-gold-500/70" />
    </section>
  );
}
