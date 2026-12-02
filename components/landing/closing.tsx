import Link from "next/link";
import { Suspense } from "react";
import { LogoWordmark, WaxSeal } from "@/components/brand";
import { FacebookIcon, WhatsAppIcon } from "@/components/icons";
import { AlponaRosette, JamdaniBorder } from "@/components/ornaments";
import { buttonClasses } from "@/components/ui";
import { toBnDigits } from "@/lib/bn";
import { BRAND } from "@/lib/constants";
import { getSiteSettings } from "@/lib/data/public";
import { formatPhoneDisplay, safeHttpUrl } from "@/lib/utils";
import { buildEnquiryMessage, buildWhatsAppLink } from "@/lib/whatsapp";
import { Reveal } from "./motion";
import { EnquiryLink } from "./whatsapp-cta";

/** The last invitation on the page: a wax seal, one line and the WhatsApp button. */
export function ClosingCta() {
  return (
    <section
      aria-labelledby="closing-title"
      className="relative isolate overflow-hidden bg-maroon-900 text-ivory-100"
    >
      <JamdaniBorder height={16} className="text-gold-500/60" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(60%_70%_at_50%_45%,#6a1830,transparent)]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 grid place-items-center">
        <AlponaRosette density="rich" size={620} strokeWidth={0.8} className="max-w-none text-gold-300/10" />
      </div>

      <Reveal className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:py-24">
        <WaxSeal tone="brand" size={84} shimmer>
          প্রি
        </WaxSeal>
        <p lang="en" className="mt-6 font-display text-[0.8rem] font-semibold tracking-[0.32em] text-gold-300 uppercase">
          Your letter awaits
        </p>
        <h2
          id="closing-title"
          className="mt-3 font-serif text-[1.9rem] leading-[1.45] font-semibold sm:text-[2.6rem] sm:leading-[1.4]"
        >
          আপনার বিশেষ দিনের <span className="text-gold-foil">চিঠিটি</span> লিখে ফেলি?
        </h2>
        <p className="mt-4 max-w-lg text-base leading-[1.85] text-ivory-200/85 sm:text-[1.0625rem]">
          কোন অনুষ্ঠান, কবে, কোন প্যাকেজ — হোয়াটসঅ্যাপে জানিয়ে দিন। বাকি গল্পটা আমরা সাজিয়ে দেব।
        </p>
        <EnquiryLink
          className={buttonClasses({ variant: "gold", size: "lg" }, "mt-8 w-full sm:w-auto")}
        >
          <WhatsAppIcon size={22} />
          WhatsApp-এ অর্ডার করুন
        </EnquiryLink>
      </Reveal>
    </section>
  );
}

const FOOTER_NAV = [
  { href: "#demo", label: "লাইভ ডেমো" },
  { href: "#features", label: "ফিচার" },
  { href: "#pricing", label: "প্যাকেজ ও মূল্য" },
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-maroon-950 text-ivory-200">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-14 pb-10 sm:px-6 grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div className="col-span-2 flex flex-col items-start gap-4 md:col-span-1">
          <LogoWordmark tone="dark" size="md" />
          <p className="max-w-sm text-[15px] leading-[1.8] text-ivory-200/75">{BRAND.tagline_bn}</p>
          <p lang="en" className="font-display text-base text-gold-300/80 italic">
            {BRAND.domain}
          </p>
        </div>

        <nav aria-label="পাতার অংশ">
          <FooterHeading>Explore</FooterHeading>
          <ul className="mt-3 flex flex-col">
            {FOOTER_NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href} className={FOOTER_LINK}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <FooterHeading>Contact</FooterHeading>
          <Suspense fallback={null}>
            <ContactLinks />
          </Suspense>
        </div>
      </div>

      <div className="border-t border-gold-500/15">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 pb-safe text-[14px] text-ivory-200/60 sm:flex-row sm:px-6 lg:px-8">
          <p>
            © {BRAND.name_bn} · <span lang="en">{BRAND.name_en}</span> — সর্বস্বত্ব সংরক্ষিত
          </p>
          <Link
            href="/admin"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-ivory-200/45 transition-colors hover:text-gold-300"
          >
            অ্যাডমিন
          </Link>
        </div>
      </div>
    </footer>
  );
}

const FOOTER_LINK =
  "inline-flex min-h-11 items-center gap-2.5 rounded-lg text-[15px] text-ivory-200/85 transition-colors hover:text-gold-300";

function FooterHeading({ children }: { children: string }) {
  return (
    <p lang="en" className="font-display text-[0.75rem] font-semibold tracking-[0.28em] text-gold-300 uppercase">
      {children}
    </p>
  );
}

async function ContactLinks() {
  const settings = await getSiteSettings();
  const facebook = safeHttpUrl(settings.facebook_url);
  const phone = formatPhoneDisplay(settings.whatsapp_number);
  return (
    <ul className="mt-3 flex flex-col">
      <li>
        <a
          href={buildWhatsAppLink(buildEnquiryMessage(), settings.whatsapp_number)}
          target="_blank"
          rel="noopener noreferrer"
          className={FOOTER_LINK}
        >
          <WhatsAppIcon size={18} className="text-[#25D366]" />
          <span className="flex flex-col leading-[1.5] lg:flex-row lg:gap-2">
            WhatsApp
            {phone && <span className="text-[14px] text-ivory-200/60 lg:text-[15px]">{toBnDigits(phone)}</span>}
          </span>
        </a>
      </li>
      {facebook && (
        <li>
          <a href={facebook} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>
            <FacebookIcon size={18} className="text-[#7FA7F5]" />
            ফেসবুক পেজ
          </a>
        </li>
      )}
    </ul>
  );
}
