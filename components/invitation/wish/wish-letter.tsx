"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useMemo, type CSSProperties } from "react";
import { WaxSeal } from "@/components/brand";
import { ThemeOrnament } from "@/components/ornaments";
import { EASE_LUXE, getInitial, Paragraphs, usePrefersReducedMotion } from "@/components/invitation/sections";
import { useVoice, VoicedLetter, VoicePlayerBar } from "@/components/invitation/voice";
import { formatBnDate } from "@/lib/bn";
import type { ThemeDefinition } from "@/lib/themes";
import { cn, splitParagraphs } from "@/lib/utils";
import { letterBlocks } from "@/lib/voice";
import { Signature } from "./signature";

export interface WishLetterProps {
  /** Salutation, e.g. "প্রিয় তানিয়া,". */
  title: string;
  /** Blank-line separated letter text. The section is hidden while it is empty. */
  body: string;
  senderName: string;
  /** Closing words before the signature; `""` keeps the default "ভালোবাসাসহ —". */
  signatureClosing?: string;
  /** The page addresses the recipient as আপনি (only the page's own copy; the letter is never changed). */
  formal?: boolean;
  /** `YYYY-MM-DD` or `""` — written as the letter's dateline. */
  date: string;
  theme: ThemeDefinition;
  /** Section ground class (the template alternates grounds). */
  className?: string;
}

/*
 * Deckled paper edge: one jagged tile per side, repeated along the edge and
 * unioned with a solid centre, so the sheet's outline looks hand-torn at
 * any height.
 */
const EDGE_TOP =
  "M0 8V3L3 2.2 6 3.2 9 1.7 12 2.9 15 2.1 18 3.4 21 1.9 24 2.7 27 1.4 30 3 33 2.2 36 3.3 39 1.8 42 2.8 45 2.1 48 3V8Z";

function edgeTile(rotate: number, width: number, height: number): string {
  const transform =
    rotate === 0
      ? ""
      : rotate === 180
        ? "rotate(180 24 4)"
        : rotate === 90
          ? "translate(8 0) rotate(90)"
          : "translate(0 48) rotate(-90)";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path transform="${transform}" d="${EDGE_TOP}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const DECKLE_IMAGE = [
  edgeTile(0, 48, 8),
  edgeTile(180, 48, 8),
  edgeTile(-90, 8, 48),
  edgeTile(90, 8, 48),
  "linear-gradient(#000, #000)",
].join(", ");
const DECKLE_POSITION = "left top, left bottom, left top, right top, center";
const DECKLE_SIZE = "48px 8px, 48px 8px, 8px 48px, 8px 48px, calc(100% - 12px) calc(100% - 12px)";
const DECKLE_REPEAT = "repeat-x, repeat-x, repeat-y, repeat-y, no-repeat";

const DECKLE_STYLE: CSSProperties = {
  maskImage: DECKLE_IMAGE,
  maskPosition: DECKLE_POSITION,
  maskSize: DECKLE_SIZE,
  maskRepeat: DECKLE_REPEAT,
  WebkitMaskImage: DECKLE_IMAGE,
  WebkitMaskPosition: DECKLE_POSITION,
  WebkitMaskSize: DECKLE_SIZE,
  WebkitMaskRepeat: DECKLE_REPEAT,
};

/** A soft crease where the sheet was folded in thirds for the envelope. */
function Crease({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 h-10 -translate-y-1/2", className)}>
      <span className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-transparent to-inv-ink/[0.035]" />
      <span className="absolute inset-x-0 top-1/2 h-px bg-inv-ink/[0.07]" />
      <span className="absolute inset-x-0 top-[calc(50%+1px)] h-px bg-inv-surface/70" />
      <span className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-transparent to-inv-ink/[0.02]" />
    </span>
  );
}

/**
 * The letter itself: a deckle-edged sheet of the theme's paper with fold
 * creases, a dateline, the salutation, the letter in the Bengali serif and a
 * signed, wax-sealed closing. It unfolds gently as it scrolls into view.
 *
 * With a voiceover, a slim player bar is pinned to the top of the sheet and
 * — when the subtitles align — the phrase being spoken is marked as it is
 * read, and tapping a phrase jumps the narration there.
 */
export function WishLetter({
  title,
  body,
  senderName,
  signatureClosing = "",
  formal = false,
  date,
  theme,
  className,
}: WishLetterProps) {
  const reducedMotion = usePrefersReducedMotion();
  const voice = useVoice();
  const salutation = title.trim();
  const dateline = formatBnDate(date);
  const dark = theme.tone === "dark";
  const sender = senderName.trim();
  const closing = signatureClosing.trim();

  const voiced = voice?.available ? voice : null;
  const segments = voiced?.alignment?.segments ?? null;
  const blocks = useMemo(() => (segments ? letterBlocks(title, body) : null), [segments, title, body]);
  // A letter that already signs off with the sender's name needs no second signature.
  const signedInText = useMemo(() => {
    if (!sender) return false;
    const paragraphs = splitParagraphs(body);
    return paragraphs.length > 0 && paragraphs[paragraphs.length - 1].includes(sender);
  }, [body, sender]);

  if (!body.trim()) return null;

  const salutationClassName =
    "relative mt-4 font-serif text-[1.45rem] leading-[1.6] font-semibold text-inv-primary sm:text-[1.6rem]";
  const bodyClassName = "relative mt-5 space-y-5 sm:space-y-6";
  const paragraphClassName = "font-serif text-[17px] leading-[2] text-inv-ink sm:text-[1.125rem]";

  return (
    <section aria-labelledby="wish-letter-title" className={cn("relative px-4 py-16 sm:px-8 sm:py-24", className)}>
      <h2 id="wish-letter-title" className="sr-only">
        {formal ? "আপনাকে লেখা চিঠি" : "তোমাকে লেখা চিঠি"}
      </h2>
      <p
        aria-hidden="true"
        lang="en"
        className="mb-8 text-center font-display text-[1.35rem] leading-[1.5] text-inv-accent italic sm:mb-10 sm:text-2xl"
      >
        a letter, just for you
      </p>

      <div className="mx-auto max-w-[36rem] [perspective:1400px]">
        <motion.div
          data-reveal=""
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 28, rotateX: -12 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: "some", margin: "0px 0px -12% 0px" }}
          transition={reducedMotion ? { duration: 0 } : { duration: 1.1, ease: EASE_LUXE }}
          style={{ transformOrigin: "50% 0%" }}
          className={cn(
            dark
              ? "drop-shadow-[0_24px_40px_rgb(0_0_0/0.5)]"
              : "drop-shadow-[0_20px_34px_rgb(90_40_45/0.16)]",
          )}
        >
          <article
            style={DECKLE_STYLE}
            className="relative bg-inv-surface bg-paper px-6 pt-10 pb-12 text-inv-ink sm:px-14 sm:pt-14 sm:pb-16"
          >
            {dark ? (
              // Night paper: lift the sheet a shade above the ground it rests on.
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-b from-inv-ink/[0.07] to-inv-ink/[0.035]" />
            ) : null}
            <span aria-hidden="true" className="pointer-events-none absolute inset-3 border border-inv-line/60 sm:inset-5" />
            <Crease className="top-1/3" />
            <Crease className="top-2/3" />

            {voiced ? <VoicePlayerBar engine={voiced.engine} className="-mt-3 mb-6 sm:-mt-6 sm:mb-8" /> : null}

            <div className="relative flex items-start justify-between gap-4">
              <ThemeOrnament
                ornament={theme.ornament}
                tone={theme.tone}
                placement="corner"
                className={cn("-ms-1 -mt-2 opacity-80", theme.ornament === "rose" && "w-12")}
              />
              {dateline ? (
                <p className="pt-1 text-end font-serif text-[15px] leading-[1.8] text-inv-muted">{dateline}</p>
              ) : null}
            </div>

            {voiced && segments && blocks ? (
              <VoicedLetter
                engine={voiced.engine}
                blocks={blocks}
                segments={segments}
                className="relative"
                salutationClassName={salutationClassName}
                bodyClassName={bodyClassName}
                paragraphClassName={paragraphClassName}
              />
            ) : (
              <>
                {salutation ? <p className={salutationClassName}>{salutation}</p> : null}
                <Paragraphs text={body} className={bodyClassName} paragraphClassName={paragraphClassName} />
              </>
            )}

            <div className="relative mt-12 flex items-end justify-between gap-4">
              <WaxSeal size={60} className="shrink-0 -rotate-[10deg]">
                {senderName.trim() ? (
                  getInitial(senderName)
                ) : (
                  <Heart aria-hidden="true" className="size-[0.62em]" strokeWidth={1.6} />
                )}
              </WaxSeal>
              {signedInText ? null : (
                <Signature name={senderName} align="end" closing={closing || undefined} />
              )}
            </div>
          </article>
        </motion.div>
      </div>
    </section>
  );
}
