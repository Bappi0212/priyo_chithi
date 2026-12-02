"use client";

import type { CSSProperties } from "react";
import { ConfettiScatter, StarField } from "@/components/ornaments";
import { Countdown } from "@/components/invitation/sections";
import type { ThemeDefinition } from "@/lib/themes";
import { cn } from "@/lib/utils";

export interface CountdownBandProps {
  /** `getCountdownTargetMs(invitation)`; `null` renders nothing. */
  targetMs: number | null;
  theme: ThemeDefinition;
  /** Ground of the section above, which the awning scallops continue (light themes). */
  edge?: "base" | "base-2";
  className?: string;
}

const AWNING = {
  base: "bg-[radial-gradient(circle_at_50%_0,var(--inv-base)_15.5px,transparent_16px)]",
  "base-2": "bg-[radial-gradient(circle_at_50%_0,var(--inv-base-2)_15.5px,transparent_16px)]",
} as const;

/*
 * On light themes the countdown sits on a band of the deep primary colour
 * (bright pastel primaries cannot carry white body text at 4.5:1). The
 * section kit draws with the page tokens, so inside the band they are
 * re-pointed at "on primary" values (only ever referencing tokens that are
 * not redefined here, so nothing becomes circular). The tiles stay barely
 * frosted and the unit labels use the full on-primary colour so the small
 * labels keep their contrast.
 */
const ON_PRIMARY_TOKENS = {
  "--inv-ink": "var(--inv-on-primary)",
  "--inv-muted": "var(--inv-on-primary)",
  "--inv-primary": "var(--inv-on-primary)",
  "--inv-accent": "var(--inv-accent-soft)",
  "--inv-surface": "color-mix(in oklab, var(--inv-on-primary) 5%, transparent)",
  "--inv-line": "color-mix(in oklab, var(--inv-on-primary) 42%, transparent)",
} as CSSProperties;

/**
 * The countdown to the party: playful tiles on a bright primary band with a
 * scalloped awning edge (light themes), or gold rings under a starry sky
 * (dark themes).
 */
export function CountdownBand({ targetMs, theme, edge = "base", className }: CountdownBandProps) {
  if (targetMs === null) return null;
  const dark = theme.tone === "dark";

  const countdown = (
    <Countdown
      targetMs={targetMs}
      variant={dark ? "rings" : "tiles"}
      title="পার্টি শুরু হতে আর বাকি"
      doneTitle="পার্টি শুরু হয়ে গেছে — চলে আসুন!"
      afterTitle="সবার ভালোবাসায় দিনটি রঙিন হয়ে রইল — আন্তরিক ধন্যবাদ"
    />
  );

  if (dark) {
    return (
      <section
        aria-label="পার্টির কাউন্টডাউন"
        className={cn("relative isolate overflow-hidden bg-inv-base-2 px-5 py-20 sm:py-24", className)}
      >
        <StarField count={28} seed={47} className="-z-10 text-inv-accent-soft opacity-70" />
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-inv-accent/50 to-transparent" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-inv-accent/50 to-transparent" />
        <div className="mx-auto max-w-xl">{countdown}</div>
      </section>
    );
  }

  return (
    <section
      aria-label="পার্টির কাউন্টডাউন"
      className={cn("relative isolate overflow-hidden bg-inv-primary-deep px-5 pt-24 pb-20 sm:pt-28 sm:pb-24", className)}
    >
      {/* Awning scallops hanging from the section above. */}
      <span
        aria-hidden="true"
        className={cn("absolute inset-x-0 top-0 h-4 bg-size-[32px_16px] bg-repeat-x", AWNING[edge])}
      />
      <ConfettiScatter count={22} seed={63} palette={theme.confetti} className="-z-10 opacity-55" />
      <div style={ON_PRIMARY_TOKENS} className="mx-auto max-w-xl">
        {countdown}
      </div>
    </section>
  );
}
