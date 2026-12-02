"use client";

import { LazyMotion, MotionConfig, domAnimation, m } from "framer-motion";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Motion context for the landing page: the small `domAnimation` feature set
 * (loaded once for every `Reveal`) and `reducedMotion="user"`, so visitors
 * who ask for less motion get a plain fade with no movement.
 */
export function LandingMotion({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

export interface RevealProps {
  children: ReactNode;
  /** Seconds before the reveal starts — use small steps (0.06–0.1) to stagger siblings. */
  delay?: number;
  /** Rise distance in px. */
  y?: number;
  className?: string;
  /** Render as a list item (inside `<ul>` / `<ol>`). */
  as?: "div" | "li";
}

/** Fades and lifts its content into place the first time it scrolls into view. */
export function Reveal({ children, delay = 0, y = 18, className, as = "div" }: RevealProps) {
  const Component = as === "li" ? m.li : m.div;
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.75, ease: EASE, delay }}
    >
      {children}
    </Component>
  );
}
