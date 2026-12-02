"use client";

import Link from "next/link";
import { WhatsAppIcon } from "@/components/icons";
import { Logo } from "@/components/brand";
import type { ExperienceMode } from "@/components/invitation/types";
import { BRAND } from "@/lib/constants";
import type { PublicBrand } from "@/lib/types";
import { cn, normalizePhone } from "@/lib/utils";
import { buildReferralMessage, buildWhatsAppLink } from "@/lib/whatsapp";
import { usePageUrl } from "./use-page-url";

export interface CreditFooterProps {
  brand: PublicBrand;
  pageUrl: string;
  mode: ExperienceMode;
  /** `theme.tone` — picks the brand mark colouring. */
  tone?: "light" | "dark";
  className?: string;
}

const LINK =
  "rounded-md underline decoration-inv-line underline-offset-4 transition-colors hover:text-inv-primary hover:decoration-inv-accent focus-visible:outline-inv-accent";

/**
 * The quiet "made with Priyo Chithi" credit at the very end of an
 * invitation, with a WhatsApp order link. Bottom padding keeps it clear of
 * floating controls and the home indicator.
 */
export function CreditFooter({ brand, pageUrl, mode, tone = "light", className }: CreditFooterProps) {
  const url = usePageUrl(pageUrl);
  const phone = normalizePhone(brand.whatsapp_number);
  const domain = (brand.domain || BRAND.domain).trim();
  const orderHref = phone ? buildWhatsAppLink(buildReferralMessage(url || `https://${domain}`), phone) : null;
  // Inside the studio preview frame, links open a new tab instead of replacing the preview.
  const homeTarget = mode === "preview" ? "_blank" : undefined;

  return (
    <footer
      className={cn(
        "relative flex flex-col items-center px-4 pt-12 pb-[calc(env(safe-area-inset-bottom)+6.5rem)] text-center",
        className,
      )}
    >
      <span aria-hidden="true" className="mb-8 h-px w-full max-w-xs bg-linear-to-r from-transparent via-inv-line to-transparent" />
      <Link
        href="/"
        target={homeTarget}
        rel={homeTarget ? "noopener" : undefined}
        prefetch={mode === "live" ? undefined : false}
        className="rounded-full p-1.5 transition-transform duration-300 ease-luxe hover:-translate-y-0.5 focus-visible:outline-inv-accent"
        aria-label={`${BRAND.name_bn} — ${BRAND.name_en}`}
      >
        <Logo size={38} tone={tone} />
      </Link>
      <p className="mt-3 text-[15px] leading-[1.8] text-inv-muted">
        ডিজিটাল চিঠিটি তৈরি করেছে{" "}
        <Link
          href="/"
          target={homeTarget}
          rel={homeTarget ? "noopener" : undefined}
          prefetch={false}
          lang="en"
          className={cn(LINK, "font-display text-[1.05rem] font-semibold text-inv-ink")}
        >
          Priyo Chithi
        </Link>
      </p>
      {orderHref ? (
        <a
          href={orderHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-inv-line px-4 text-[15px] leading-[1.6] font-medium text-inv-ink transition-colors hover:border-inv-accent hover:bg-inv-primary/5 focus-visible:outline-inv-accent"
        >
          <WhatsAppIcon className="size-4 text-inv-accent" />
          আপনার অনুষ্ঠানের জন্য অর্ডার করুন
          <span className="sr-only">(হোয়াটসঅ্যাপে, নতুন ট্যাবে খুলবে)</span>
        </a>
      ) : (
        <Link
          href="/"
          target={homeTarget}
          prefetch={false}
          className={cn(LINK, "mt-2 inline-flex min-h-11 items-center text-[15px] leading-[1.6] font-medium text-inv-ink")}
        >
          আপনার অনুষ্ঠানের জন্য অর্ডার করুন
        </Link>
      )}
      <p lang="en" className="mt-4 font-display text-[0.78rem] leading-[1.6] font-semibold tracking-[0.3em] text-inv-muted uppercase">
        {domain}
      </p>
    </footer>
  );
}
