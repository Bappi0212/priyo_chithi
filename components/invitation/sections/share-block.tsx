"use client";

import type { ReactNode } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { ButtonLink, CopyButton } from "@/components/ui";
import { resolveTheme } from "@/lib/themes";
import type { PublicInvitation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { buildShareMessage, buildWhatsAppLink } from "@/lib/whatsapp";
import { Reveal } from "./reveal";
import { usePageUrl } from "./use-page-url";
import { legiblePrimaryStyle } from "./utils";

export interface ShareBlockProps {
  invitation: PublicInvitation;
  /** Absolute page URL; falls back to the current address. */
  pageUrl: string;
  title?: ReactNode;
  text?: ReactNode;
  className?: string;
}

const COPY = {
  wedding: {
    title: "আনন্দের খবরটি পৌঁছে দিন",
    text: "নিমন্ত্রণপত্রটি প্রিয়জনদের সঙ্গে শেয়ার করুন — এক ক্লিকেই সবাই দেখে নিতে পারবেন সময়, ঠিকানা আর ম্যাপ।",
  },
  birthday_invite: {
    title: "বন্ধুদেরও জানিয়ে দিন",
    text: "নিমন্ত্রণপত্রটি শেয়ার করুন — আনন্দ ভাগ করলে আরও বাড়ে।",
  },
  birthday_wish: {
    title: "ভালোবাসাটুকু ছড়িয়ে দিন",
    text: "চিঠিটি শেয়ার করুন, যেন সবাই মিলে জন্মদিনের শুভেচ্ছা জানাতে পারে।",
  },
} as const;

/** Share call to action: WhatsApp with a ready-made Bengali message, plus copy-link. */
export function ShareBlock({ invitation, pageUrl, title, text, className }: ShareBlockProps) {
  const url = usePageUrl(pageUrl);
  const copy = COPY[invitation.type];
  const shareHref = buildWhatsAppLink(buildShareMessage(invitation, url));

  return (
    <Reveal className={cn("mx-auto w-full max-w-xl", className)}>
      <div
        style={legiblePrimaryStyle(resolveTheme(invitation.theme, invitation.type))}
        className="relative flex flex-col items-center rounded-[1.75rem] border border-inv-line bg-inv-surface/70 px-5 py-8 text-center sm:px-10"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-[1.45rem] border border-inv-line/50"
        />
        <h2 className="relative font-serif text-[1.4rem] leading-[1.55] font-semibold text-inv-ink">
          {title ?? copy.title}
        </h2>
        <p className="relative mt-2 max-w-md text-base leading-[1.8] text-inv-muted">{text ?? copy.text}</p>
        <div className="relative mt-6 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
          <ButtonLink
            href={shareHref}
            newTab
            variant="whatsapp"
            size="md"
            leftIcon={<WhatsAppIcon />}
            className="sm:min-w-56"
          >
            WhatsApp-এ শেয়ার করুন
          </ButtonLink>
          <CopyButton
            value={() => url || window.location.href.split("#")[0]}
            tone="inv"
            variant="secondary"
            size="md"
            label="লিংক কপি করুন"
            copiedLabel="লিংক কপি হয়েছে"
            className="sm:min-w-48"
          />
        </div>
      </div>
    </Reveal>
  );
}
