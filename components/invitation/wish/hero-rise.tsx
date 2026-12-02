"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { EASE_LUXE } from "@/components/invitation/sections";

export interface HeroRiseProps {
  /** `true` once the envelope has been opened; only ever flips false → true. */
  opened: boolean;
  /** Seconds after opening before this element rises in. */
  delay?: number;
  /** Rise distance in px. */
  y?: number;
  /** Start slightly smaller (portraits, seals). */
  scale?: number;
  reducedMotion: boolean;
  /** `span` for pieces that sit inside a heading. */
  as?: "div" | "span";
  className?: string;
  children?: ReactNode;
}

/**
 * A hero element that waits under the envelope and rises into place when
 * the letter is opened. Carries `data-reveal` so it is visible without
 * JavaScript; with reduced motion it simply appears.
 */
export function HeroRise({
  opened,
  delay = 0,
  y = 18,
  scale = 1,
  reducedMotion,
  as = "div",
  className,
  children,
}: HeroRiseProps) {
  const Component = as === "span" ? motion.span : motion.div;
  const hidden = reducedMotion ? { opacity: 0 } : { opacity: 0, y, scale };
  return (
    <Component
      data-reveal=""
      initial={false}
      animate={opened ? { opacity: 1, y: 0, scale: 1 } : hidden}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.9, delay, ease: EASE_LUXE }}
      className={className}
    >
      {children}
    </Component>
  );
}
