import type { Metadata } from "next";
import { Suspense } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { ClosingCta, SiteFooter } from "@/components/landing/closing";
import { Faq } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { Hero } from "@/components/landing/hero";
import { OrganizationJsonLd } from "@/components/landing/json-ld";
import { LandingMotion } from "@/components/landing/motion";
import { Pricing } from "@/components/landing/pricing";
import { Showcase } from "@/components/landing/showcase";
import { SiteHeader } from "@/components/landing/site-header";
import { Steps } from "@/components/landing/steps";
import { EnquiryLink } from "@/components/landing/whatsapp-cta";
import { BRAND } from "@/lib/constants";

const TITLE = `${BRAND.name_bn} — ${BRAND.name_en} | বিয়ে ও জন্মদিনের ডিজিটাল ইনভাইটেশন ওয়েবসাইট`;
const DESCRIPTION = `${BRAND.tagline_bn}। ${BRAND.tagline_en}.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "bn_BD",
    url: "/",
    siteName: `${BRAND.name_bn} — ${BRAND.name_en}`,
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: "/brand/og-default.jpg",
        width: 1200,
        height: 630,
        alt: `${BRAND.name_bn} — ${BRAND.name_en}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/brand/og-default.jpg"],
  },
};

/**
 * The brand's shop window. Fully prerendered: the only data comes from the
 * cached settings and showcase readers, each read inside its own Suspense
 * boundary so a storage hiccup never holds the rest of the page back.
 */
export default function HomePage() {
  return (
    <LandingMotion>
      <SiteHeader
        cta={
          <EnquiryLink
            label="WhatsApp-এ অর্ডার করুন"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-gold-300/50 bg-ivory-50/[0.06] px-2.5 text-[15px] font-semibold text-ivory-50 transition-colors hover:border-gold-300 hover:bg-ivory-50/10 sm:px-4"
          >
            <WhatsAppIcon size={20} className="text-[#25D366]" />
            <span className="hidden sm:inline">অর্ডার করুন</span>
          </EnquiryLink>
        }
      />
      <main id="main" className="flex-1">
        <Hero />
        <Showcase />
        <Features />
        <Steps />
        <Pricing />
        <Faq />
        <ClosingCta />
      </main>
      <SiteFooter />
      <Suspense fallback={null}>
        <OrganizationJsonLd />
      </Suspense>
    </LandingMotion>
  );
}
