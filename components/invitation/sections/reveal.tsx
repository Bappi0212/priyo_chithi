"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { useMediaQuery } from "@/lib/hooks/use-media-query";

export const EASE_LUXE = [0.22, 1, 0.36, 1] as const;

const ELEMENTS = {
  div: motion.div,
  section: motion.section,
  article: motion.article,
  li: motion.li,
  header: motion.header,
  footer: motion.footer,
  p: motion.p,
  span: motion.span,
} as const;

export type RevealElement = keyof typeof ELEMENTS;

export interface RevealProps {
  children?: ReactNode;
  /** Seconds before this element starts revealing (use for gentle staggers). */
  delay?: number;
  /** Rise distance in px (12–24 reads best). */
  y?: number;
  /** Seconds. */
  duration?: number;
  className?: string;
  /** Element to render. Defaults to `div`. */
  as?: RevealElement;
  id?: string;
}

/** Shared media query so every Reveal reads one subscription. */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

/**
 * Fade + rise the first time the element scrolls into view.
 *
 * The prerendered markup is identical for everyone; with reduced motion the
 * content is shown at once after hydration, without any movement. Carries
 * `data-reveal` so the experience's noscript style shows it without JavaScript.
 */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  duration = 0.75,
  className,
  as = "div",
  id,
}: RevealProps) {
  const reduced = usePrefersReducedMotion();
  const Component = ELEMENTS[as];

  if (reduced) {
    return (
      <Component
        data-reveal=""
        id={id}
        className={className}
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0 }}
      >
        {children}
      </Component>
    );
  }

  return (
    <Component
      data-reveal=""
      id={id}
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      // "some" (not a fraction) so very tall blocks still trigger on small screens.
      viewport={{ once: true, amount: "some", margin: "0px 0px -10% 0px" }}
      transition={{ duration, delay, ease: EASE_LUXE }}
    >
      {children}
    </Component>
  );
}
