"use client";

import { useId } from "react";
import { ThemeOrnament } from "@/components/ornaments";
import { SectionHeading } from "@/components/invitation/sections";
import type { ThemeDefinition } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { CandleCake, clampCandleCount } from "./candle-cake";

export interface CandleSectionProps {
  candleCount: number;
  surpriseNote: string;
  /** Status line once every candle is out; `""` keeps the default. */
  surpriseLead: string;
  /** Addresses the recipient formally ("আপনি") instead of warmly ("তুমি"). */
  formal: boolean;
  senderName: string;
  theme: ThemeDefinition;
  /** Section ground class (the template alternates grounds). */
  className?: string;
}

/** "মোমবাতি নিভিয়ে উইশ করুন" — the candle-blowing surprise as a page section. */
export function CandleSection({
  candleCount,
  surpriseNote,
  surpriseLead,
  formal,
  senderName,
  theme,
  className,
}: CandleSectionProps) {
  const headingId = useId();
  const dark = theme.tone === "dark";

  return (
    <section
      aria-labelledby={headingId}
      className={cn("relative isolate overflow-hidden px-5 py-20 sm:px-8 sm:py-24", className)}
    >
      {dark ? (
        <ThemeOrnament ornament={theme.ornament} tone={theme.tone} placement="backdrop" seed={23} className="-z-10 opacity-80" />
      ) : null}
      <SectionHeading
        id={headingId}
        eyebrow="Make a Wish"
        title="মোমবাতি নিভিয়ে উইশ করুন"
        subtitle={`চোখ বন্ধ করে মনে মনে একটা ইচ্ছে করুন, তারপর ফুঁ দিয়ে নিভিয়ে দিন ${
          clampCandleCount(candleCount) === 1 ? "মোমবাতিটা" : "সবকটা মোমবাতি"
        }।`}
        ornament={theme.ornament}
        tone={theme.tone}
      />
      <CandleCake
        count={candleCount}
        surpriseNote={surpriseNote}
        surpriseLead={surpriseLead}
        formal={formal}
        senderName={senderName}
        theme={theme}
        className="mt-14 sm:mt-16"
      />
    </section>
  );
}
