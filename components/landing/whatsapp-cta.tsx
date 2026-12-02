import { Suspense, type ReactNode } from "react";
import { getSiteSettings } from "@/lib/data/public";
import { buildEnquiryMessage, buildWhatsAppLink } from "@/lib/whatsapp";

export interface EnquiryLinkProps {
  className?: string;
  children: ReactNode;
  /** Accessible name when the visible label is shortened (icon-only on phones). */
  label?: string;
}

/**
 * "Talk to us on WhatsApp" link with the ready-made Bengali enquiry, sent to
 * the business number from the site settings.
 *
 * Settings come from a cached reader, so in normal operation the link is part
 * of the prerendered page. If storage is briefly unreachable the reader is
 * not cacheable; the boundary then shows an inert look-alike for a moment
 * instead of holding the whole page back.
 */
export function EnquiryLink({ className, children, label }: EnquiryLinkProps) {
  return (
    <Suspense
      fallback={
        <span className={className} aria-disabled="true">
          {children}
        </span>
      }
    >
      <EnquiryAnchor className={className} label={label}>
        {children}
      </EnquiryAnchor>
    </Suspense>
  );
}

async function EnquiryAnchor({ className, children, label }: EnquiryLinkProps) {
  const settings = await getSiteSettings();
  return (
    <a
      href={buildWhatsAppLink(buildEnquiryMessage(), settings.whatsapp_number)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={className}
    >
      {children}
    </a>
  );
}
