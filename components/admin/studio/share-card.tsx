"use client";

import { WhatsAppIcon } from "@/components/icons";
import { SmartImage } from "@/components/ui";
import { cleanDomain } from "@/lib/site";

export interface SharePreviewCardProps {
  /** Site-relative share-card path computed on the server (`/og/{slug}/{version}.jpg`). */
  imagePath: string;
  title: string;
  description: string;
  domain: string;
  /** The draft has changes the card does not show yet. */
  stale: boolean;
}

/** How the saved link unfurls in a WhatsApp chat. */
export function SharePreviewCard({ imagePath, title, description, domain, stale }: SharePreviewCardProps) {
  return (
    <section
      aria-labelledby="studio-share-heading"
      className="rounded-2xl border border-gold-500/30 bg-white p-4 shadow-card sm:p-5"
    >
      <div className="mb-3 flex items-center gap-2.5">
        <WhatsAppIcon aria-hidden="true" className="size-5 text-whatsapp-deep" />
        <h2
          id="studio-share-heading"
          className="font-serif text-[17px] leading-[1.5] font-semibold text-maroon-900"
        >
          WhatsApp preview
        </h2>
        <span className="text-[15px] leading-[1.6] text-gold-700">শেয়ার প্রিভিউ</span>
      </div>
      <div className="rounded-2xl bg-[#efeae2] p-3 sm:p-4">
        <div className="ms-auto max-w-sm rounded-xl rounded-se-sm bg-[#d9fdd3] p-1.5 shadow-[0_1px_0.5px_rgb(0_0_0/0.13)]">
          <div className="overflow-hidden rounded-lg bg-[#d1f4cc]">
            <SmartImage
              src={imagePath}
              alt="Share card"
              width={1200}
              height={630}
              unoptimized
              sizes="(min-width: 640px) 384px, 90vw"
              className="block aspect-[1200/630] h-auto w-full object-cover"
            />
            <div lang="bn" className="px-3 py-2.5">
              <p className="text-[15px] leading-[1.6] font-semibold text-[#111b21]">{title}</p>
              <p className="mt-0.5 text-[15px] leading-[1.65] text-[#3b4a54]">{description}</p>
              <p lang="en" className="mt-1 text-[15px] leading-[1.5] text-[#667781]">
                {cleanDomain(domain)}
              </p>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-[15px] leading-[1.65] text-ink-500">
        {stale
          ? "Showing the last saved version — save to update the card."
          : "Every save creates a fresh card, so WhatsApp never shows an old preview."}
      </p>
    </section>
  );
}
