import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LogoWordmark, WaxSeal } from "@/components/brand";
import { AlponaDivider, LotusMotif } from "@/components/ornaments";
import { BRAND } from "@/lib/constants";

export type UnavailableReason = "paused" | "expired" | "unknown";

export interface UnavailableLetterProps {
  reason: UnavailableReason;
  /** Brand name in the footer and link (defaults to "প্রিয় চিঠি"). */
  brandName?: string;
}

const COPY: Record<UnavailableReason, { label: string; title: string; body: string }> = {
  paused: {
    label: "Letter paused",
    title: "এই চিঠিটি এখন আর খোলা নেই",
    body: "চিঠির প্রেরক আপাতত লিংকটি বন্ধ রেখেছেন। প্রয়োজনে যিনি আপনাকে লিংকটি পাঠিয়েছেন, তাঁর সঙ্গে একটু যোগাযোগ করে নিন।",
  },
  expired: {
    label: "Letter expired",
    title: "এই চিঠির সময় ফুরিয়েছে",
    body: "অনুষ্ঠান শেষে লিংকটির মেয়াদ পূর্ণ হয়েছে। যাঁরা ভালোবেসে আপনাকে চিঠিটি পাঠিয়েছিলেন, তাঁদের শুভকামনা আপনার সঙ্গেই থাকুক।",
  },
  unknown: {
    label: "Letter not found",
    title: "চিঠিটি খুঁজে পাওয়া যায়নি",
    body: "লিংকটিতে হয়তো কোনো ভুল রয়ে গেছে, অথবা চিঠিটি সরিয়ে নেওয়া হয়েছে। লিংকটি আরেকবার মিলিয়ে দেখুন।",
  },
};

/** A closed maroon envelope held by the house seal. */
function SealedEnvelope() {
  return (
    <div aria-hidden="true" className="relative w-52 -rotate-2 sm:w-60">
      <div
        className="relative aspect-[3/2] overflow-hidden rounded-[5px] bg-maroon-800 shadow-luxe"
        style={{ boxShadow: "0 22px 44px -22px rgb(45 8 17 / 0.55), 0 2px 6px -2px rgb(45 8 17 / 0.3)" }}
      >
        <div
          className="absolute inset-0 bg-linear-to-b from-maroon-700 to-maroon-900"
          style={{ clipPath: "polygon(0 100%, 50% 46%, 100% 100%)" }}
        />
        <div
          className="absolute inset-0 bg-linear-to-b from-maroon-800 to-maroon-950"
          style={{ clipPath: "polygon(0 0, 100% 0, 50% 58%)" }}
        />
        <svg
          viewBox="0 0 300 200"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full text-gold-300"
        >
          <path
            d="M0 200 L150 92 L300 200 M0 0 L150 116 L300 0"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <rect
            x="0.5"
            y="0.5"
            width="299"
            height="199"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.45"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div className="absolute top-[58%] left-1/2 -translate-x-1/2 -translate-y-1/2">
        <WaxSeal size={64} tone="brand">
          <LotusMotif size={26} />
        </WaxSeal>
      </div>
    </div>
  );
}

/**
 * The graceful page for a paused, expired or unknown invitation link.
 * Uses the brand palette (not the invitation theme) and works as a Server
 * Component or inside a Client Component. Renders a `<main>` landmark.
 */
export function UnavailableLetter({ reason, brandName = BRAND.name_bn }: UnavailableLetterProps) {
  const copy = COPY[reason];

  return (
    <main
      lang="bn"
      className="relative flex min-h-dvh flex-col items-center overflow-x-clip bg-ivory-100 px-6 pt-16 pb-10 text-ink-900"
    >
      <div aria-hidden="true" className="bg-paper pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[60%]"
        style={{
          background:
            "radial-gradient(60% 55% at 50% 30%, rgb(226 194 117 / 0.22), transparent 70%)",
        }}
      />

      <div className="relative flex w-full max-w-md flex-1 flex-col items-center justify-center text-center">
        <SealedEnvelope />

        <p className="mt-12 font-display text-xs font-semibold tracking-[0.28em] text-gold-700 uppercase">
          {copy.label}
        </p>
        <h1 className="mt-3 font-serif text-[1.7rem] leading-[1.5] font-semibold text-maroon-900 sm:text-3xl">
          {copy.title}
        </h1>
        <AlponaDivider variant="compact" size={150} className="mt-4 text-gold-500" />
        <p className="mt-5 text-base leading-[1.85] text-ink-600 sm:text-[17px]">{copy.body}</p>

        <Link
          href="/"
          className="group mt-9 inline-flex min-h-12 items-center gap-2 rounded-full border border-gold-500/60 bg-ivory-50/70 px-6 text-base leading-[1.6] text-maroon-900 shadow-[0_8px_24px_-16px_rgb(45_8_17/0.5)] transition-colors duration-300 hover:border-gold-500 hover:bg-ivory-50"
        >
          {brandName} ঘুরে দেখুন
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform duration-300 ease-luxe group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      <footer className="relative mt-12 flex flex-col items-center gap-1 text-center">
        <LogoWordmark size="sm" withMark={false} className="opacity-80" />
      </footer>
    </main>
  );
}

export default UnavailableLetter;
