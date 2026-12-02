"use client";

import { useState, type CSSProperties } from "react";
import { WaxSeal } from "@/components/brand";
import { AlponaDivider, AlponaRosette, LotusMotif, SparkleMotif } from "@/components/ornaments";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import {
  ENVELOPE_BODY as BODY,
  ENVELOPE_FLAP as FLAP,
  ENVELOPE_FLAP_INNER as FLAP_INNER,
  ENVELOPE_POCKET as POCKET,
  ENVELOPE_POCKET_EDGES as POCKET_EDGES,
  ENVELOPE_POCKET_SEAMS as POCKET_SEAMS,
} from "./envelope-paths";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";


const SPARKLES = [
  { left: "6%", top: "18%", size: 14, delay: "0s" },
  { left: "88%", top: "10%", size: 18, delay: "0.9s" },
  { left: "92%", top: "62%", size: 12, delay: "1.6s" },
  { left: "3%", top: "70%", size: 10, delay: "2.2s" },
] as const;

function timed(transform: string, duration: number, delay: number, reduced: boolean): CSSProperties {
  return {
    transform,
    transition: reduced ? "none" : `transform ${duration}s ${EASE} ${delay}s, opacity ${duration}s ${EASE} ${delay}s`,
  };
}

/**
 * The hero's signature piece: a maroon envelope held by the Priyo Chithi wax
 * seal. Tapping (or pressing Enter / Space) breaks the seal, lifts the flap
 * and slides out a small invitation card; tapping again tucks it back in.
 * Only transform and opacity animate; with reduced motion it simply switches.
 */
export function HeroEnvelope() {
  const [open, setOpen] = useState(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  const flapStyle: CSSProperties = {
    transform: open ? "rotateX(180deg)" : "rotateX(0deg)",
    transformOrigin: "50% 0%",
    zIndex: open ? 10 : 30,
    // The flap drops behind the card only once it has swung past upright.
    transition: reduced
      ? "none"
      : open
        ? `transform 0.75s ${EASE} 0.1s, z-index 0s linear 0.42s`
        : `transform 0.75s ${EASE} 0.45s, z-index 0s linear 0.8s`,
  };
  const cardStyle = timed(
    open ? "translateY(-36%)" : "translateY(0)",
    0.85,
    open ? 0.5 : 0,
    reduced,
  );
  const sealStyle: CSSProperties = {
    ...timed(open ? "translate(-50%, -50%) scale(0.6)" : "translate(-50%, -50%) scale(1)", 0.35, open ? 0 : 1.05, reduced),
    opacity: open ? 0 : 1,
  };

  return (
    <div className="relative mx-auto w-full max-w-[21rem] sm:max-w-[25rem] lg:max-w-[29rem]">
      {/* Halo: a slowly turning alpona rosette and a few twinkling sparks. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="absolute aspect-square w-[118%] rounded-full bg-[radial-gradient(closest-side,rgb(226_194_117/0.16),transparent)]" />
        <AlponaRosette
          density="rich"
          size="100%"
          strokeWidth={0.8}
          className="w-[108%] animate-spin-slow text-gold-300/18 motion-reduce:animate-none"
        />
        {SPARKLES.map((spark) => (
          <span
            key={spark.left}
            className="absolute animate-twinkle text-gold-200 motion-reduce:animate-none"
            style={{ left: spark.left, top: spark.top, animationDelay: spark.delay }}
          >
            <SparkleMotif size={spark.size} />
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="group relative block w-full rounded-3xl pt-[38%] pb-2 outline-offset-8"
      >
        <span className="relative block animate-float motion-reduce:animate-none">
          <span
            aria-hidden="true"
            className="relative block aspect-[10/7] drop-shadow-[0_28px_34px_rgb(10_2_4/0.5)] [perspective:1400px]"
          >
            {/* Inside of the envelope */}
            <svg viewBox="0 0 400 280" preserveAspectRatio="none" className="absolute inset-0 size-full">
              <path d={BODY} fill="#2D0811" />
              <path d={BODY} fill="none" stroke="#C8A252" strokeOpacity="0.35" strokeWidth="1.5" transform="translate(12 12) scale(0.94)" />
            </svg>

            {/* The invitation card */}
            <span
              className="absolute inset-x-[7%] top-[5%] z-20 flex h-[90%] flex-col items-center rounded-[6px] bg-ivory-50 bg-paper px-3 pt-[6%] text-center shadow-[0_-6px_20px_-10px_rgb(45_8_17/0.45)]"
              style={cardStyle}
            >
              <span className="pointer-events-none absolute inset-[6px] rounded-[3px] border border-gold-500/55" />
              <span className="pointer-events-none absolute inset-[10px] rounded-[2px] border border-gold-500/25" />
              <LotusMotif size={26} className="text-gold-600" />
              <span className="mt-1 font-serif text-[1.05rem] leading-[1.5] font-semibold text-maroon-900 sm:text-[1.3rem]">
                সাদর আমন্ত্রণ
              </span>
              <AlponaDivider variant="compact" size={96} className="my-0.5 text-gold-500" />
              <span className="max-w-[15rem] text-[0.7rem] leading-[1.7] text-ink-600 sm:text-[0.8rem]">
                প্রিয়জনের বিশেষ দিনের সব খবর, এক লিংকে
              </span>
              <span
                lang="en"
                className="mt-1.5 font-display text-[0.62rem] font-semibold tracking-[0.14em] text-gold-700 sm:text-[0.7rem]"
              >
                priyochithi.com/your-day
              </span>
            </span>

            {/* Front pocket */}
            <svg viewBox="0 0 400 280" preserveAspectRatio="none" className="absolute inset-0 z-[25] size-full">
              <defs>
                <linearGradient id="pc-hero-pocket" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#6A1830" />
                  <stop offset="1" stopColor="#4A0E1C" />
                </linearGradient>
              </defs>
              <path d={POCKET} fill="url(#pc-hero-pocket)" />
              <path d={POCKET_SEAMS} fill="none" stroke="#2D0811" strokeOpacity="0.55" strokeWidth="2" />
              <path d={POCKET_SEAMS} fill="none" stroke="#E2C275" strokeOpacity="0.28" strokeWidth="1" transform="translate(0 2)" />
              <path d={POCKET_EDGES} fill="none" stroke="#E2C275" strokeOpacity="0.45" strokeWidth="1" />
            </svg>

            {/* Flap */}
            <span className="absolute inset-0 block" style={flapStyle}>
              <svg viewBox="0 0 400 280" preserveAspectRatio="none" className="absolute inset-0 size-full">
                <defs>
                  <linearGradient id="pc-hero-flap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#5E1529" />
                    <stop offset="1" stopColor="#7A2139" />
                  </linearGradient>
                </defs>
                <path d={FLAP} fill="url(#pc-hero-flap)" />
                <path d={FLAP} fill="none" stroke="#E2C275" strokeOpacity="0.6" strokeWidth="1.2" />
                <path d={FLAP_INNER} fill="none" stroke="#E2C275" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="1 5" strokeLinecap="round" />
              </svg>
            </span>

            {/* Wax seal on the flap's tip */}
            <span className="absolute top-[54%] left-1/2 z-40 block" style={sealStyle}>
              <span className="block sm:scale-110 lg:scale-125">
                <span className="block transition-transform duration-500 ease-luxe group-hover:scale-105 group-active:scale-95">
                  <WaxSeal tone="brand" size={72} shimmer>
                    প্রি
                  </WaxSeal>
                </span>
              </span>
            </span>
          </span>
        </span>

        <span className="mt-6 flex min-h-11 items-center justify-center gap-2 text-[15px] font-medium text-gold-200">
          <span className="h-px w-8 bg-linear-to-r from-transparent to-gold-300/60" aria-hidden="true" />
          {open ? "চিঠিটি আবার খামে রাখুন" : "সিলমোহরে চাপ দিয়ে খামটি খুলুন"}
          <span className="h-px w-8 bg-linear-to-l from-transparent to-gold-300/60" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
