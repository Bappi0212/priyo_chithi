"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useId } from "react";
import { WaxSeal } from "@/components/brand";
import { ThemeOrnament } from "@/components/ornaments";
import { EASE_LUXE, Paragraphs } from "@/components/invitation/sections";
import type { ThemeDefinition } from "@/lib/themes";
import { Signature } from "./signature";

/** Shown when the admin has not written a surprise note. */
export const DEFAULT_SURPRISE_NOTE =
  "চোখ বন্ধ করে যা চাইলে, সবটুকু যেন সত্যি হয়।\n\nনতুন বছরটা ভরে উঠুক হাসি, আলো আর ভালোবাসায় — শুভ জন্মদিন!";

/** Formal ("আপনি") counterpart of the default note. */
export const DEFAULT_FORMAL_SURPRISE_NOTE =
  "চোখ বন্ধ করে যা চাইলেন, সবটুকু যেন সত্যি হয়।\n\nনতুন বছরটা ভরে উঠুক হাসি, আলো আর ভালোবাসায় — শুভ জন্মদিন!";

export interface SurpriseNoteProps {
  note: string;
  /** Formal address: "আপনার জন্য…" heading and the formal default note. */
  formal: boolean;
  senderName: string;
  theme: ThemeDefinition;
  reducedMotion: boolean;
}

/** The hidden note that opens once every candle is out: a sealed card that rises into view. */
export function SurpriseNote({ note, formal, senderName, theme, reducedMotion }: SurpriseNoteProps) {
  const headingId = useId();
  const text = note.trim() || (formal ? DEFAULT_FORMAL_SURPRISE_NOTE : DEFAULT_SURPRISE_NOTE);

  return (
    <motion.article
      aria-labelledby={headingId}
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 26, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.85, delay: 0.35, ease: EASE_LUXE }}
      className="relative mx-auto mt-14 w-full max-w-[30rem]"
    >
      <div className="relative rounded-[3px] border border-inv-line bg-inv-surface bg-paper px-6 pt-14 pb-10 text-center shadow-[0_26px_50px_-28px_rgb(0_0_0/0.5)] sm:px-10">
        {theme.tone === "dark" ? (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-b from-inv-ink/[0.07] to-inv-ink/[0.035]" />
        ) : null}
        <span aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-[2px] border border-inv-line/50" />
        <span className="absolute -top-8 left-1/2 -translate-x-1/2">
          <WaxSeal size={64}>
            <Heart aria-hidden="true" className="size-[0.62em]" strokeWidth={1.7} />
          </WaxSeal>
        </span>
        <p lang="en" aria-hidden="true" className="relative font-display text-[1.2rem] leading-[1.5] text-inv-accent italic">
          a little surprise
        </p>
        <h3 id={headingId} className="relative mt-1 font-serif text-[1.45rem] leading-[1.55] font-semibold text-balance text-inv-ink">
          {formal ? "আপনার জন্য ছোট্ট একটা চমক" : "তোমার জন্য ছোট্ট একটা চমক"}
        </h3>
        <div className="relative mx-auto mt-3 flex w-44 max-w-full justify-center">
          <ThemeOrnament ornament={theme.ornament} tone={theme.tone} placement="divider" />
        </div>
        <Paragraphs
          text={text}
          className="relative mt-5 space-y-4 text-start sm:text-center"
          paragraphClassName="font-serif text-[17px] leading-[1.95] text-inv-ink"
        />
        <Signature name={senderName} closing="ইতি," align="end" className="relative mt-7" />
      </div>
    </motion.article>
  );
}
