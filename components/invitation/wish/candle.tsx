"use client";

import { motion } from "framer-motion";
import { useId, type CSSProperties } from "react";
import { toBnDigits } from "@/lib/bn";
import { cn } from "@/lib/utils";

/** Height of one candle (flame, wick and body) in cake drawing units. */
export const CANDLE_HEIGHT = 76;

/* Real fire colours: flames are the same warm light on every theme. */
const FLAME = {
  core: "#FFFDF2",
  inner: "#FFE7A3",
  mid: "#FFC04D",
  outer: "#FF8E2B",
  base: "#86B4FF",
  halo: "255 198 104",
  wick: "#3B2A22",
  ember: "#FF7A2F",
} as const;

/* Each flame dances to its own rhythm so the row never flickers in unison. */
const FLICKER_DURATIONS = [1.3, 1.62, 1.44, 1.76, 1.36, 1.56, 1.7];

const STRIPES = [0, 1, 2, 3, 4].map((k) => {
  const y = 33 + k * 7.5;
  return `-4.5,${y + 3.5} 4.5,${y} 4.5,${y + 2.6} -4.5,${y + 6.1}`;
});

export interface CandleColors {
  body: string;
  stripe: string;
}

export interface CandleProps {
  /** Zero-based position, left to right. */
  index: number;
  lit: boolean;
  onBlow: (index: number) => void;
  colors: CandleColors;
  reducedMotion: boolean;
  /** Position and size inside the cake box (percentages). */
  style: CSSProperties;
  /** Candles in the back row sit under the front row. */
  back: boolean;
}

/**
 * One candle on the cake, drawn as an inline SVG inside a real button:
 * a flickering flame with a warm halo while lit; a curl of smoke and a
 * dying ember on the wick when it is blown out.
 */
export function Candle({ index, lit, onBlow, colors, reducedMotion, style, back }: CandleProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const flameId = `${uid}-flame`;
  const haloId = `${uid}-halo`;
  const number = toBnDigits(index + 1);
  const label = lit ? `মোমবাতি ${number} — জ্বলছে, ফুঁ দিয়ে নেভাও` : `মোমবাতি ${number} — নিভে গেছে`;

  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={!lit || undefined}
      onClick={() => {
        if (lit) onBlow(index);
      }}
      style={style}
      className={cn(
        "group absolute min-w-11 -translate-x-1/2 rounded-2xl outline-offset-2 focus-visible:outline-2 focus-visible:outline-inv-accent",
        lit ? "cursor-pointer" : "cursor-default",
        back ? "z-[1]" : "z-[2]",
      )}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="-12 0 24 76"
        className="absolute bottom-0 left-1/2 h-full w-auto -translate-x-1/2 overflow-visible"
        style={{ aspectRatio: "24 / 76" }}
      >
        <defs>
          <radialGradient id={flameId} cx="0.5" cy="0.72" r="0.62">
            <stop offset="0" stopColor={FLAME.core} />
            <stop offset="0.32" stopColor={FLAME.inner} />
            <stop offset="0.64" stopColor={FLAME.mid} />
            <stop offset="1" stopColor={FLAME.outer} stopOpacity="0.85" />
          </radialGradient>
          <radialGradient id={haloId}>
            <stop offset="0" stopColor={`rgb(${FLAME.halo})`} stopOpacity="0.6" />
            <stop offset="0.45" stopColor={`rgb(${FLAME.halo})`} stopOpacity="0.18" />
            <stop offset="1" stopColor={`rgb(${FLAME.halo})`} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Halo */}
        <circle
          cx="0"
          cy="16"
          r="30"
          fill={`url(#${haloId})`}
          className="transition-opacity duration-700"
          style={{ opacity: lit ? 1 : 0 }}
        />

        {/* Body */}
        <rect x="-4.5" y="30" width="9" height="46" rx="1.6" fill={colors.body} />
        {STRIPES.map((points) => (
          <polygon key={points} points={points} fill={colors.stripe} opacity="0.9" />
        ))}
        <rect x="-2.7" y="31.5" width="1.4" height="43" rx="0.7" fill="#fff" opacity="0.32" />
        <rect x="2.2" y="31.5" width="2.3" height="44" fill="#000" opacity="0.08" />
        <ellipse cx="0" cy="30.2" rx="4.5" ry="1.3" fill={colors.body} />
        <path d="M-4.5 30.2c.4 2.6 1.6 3 1.7 5.2.1 1.3 1.5 1.3 1.6 0" fill={colors.body} />

        {/* Wick */}
        <path
          d="M0 31c.5-2.3-.6-3.7.3-6.4"
          fill="none"
          stroke={FLAME.wick}
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Flame: the outer group handles blowing out, the inner one the flicker. */}
        <g
          className="transition-[opacity,transform] duration-500 ease-out [transform-box:fill-box] [transform-origin:50%_100%]"
          style={{ opacity: lit ? 1 : 0, transform: lit ? "scale(1)" : "scale(0.2, 0.35)" }}
        >
          <g
            className={cn(
              "[transform-box:fill-box] [transform-origin:50%_100%]",
              lit && !reducedMotion && "animate-flicker",
            )}
            style={{
              animationDuration: `${FLICKER_DURATIONS[index % FLICKER_DURATIONS.length]}s`,
              animationDelay: `${-index * 0.29}s`,
            }}
          >
            <path
              d="M0 1.5C5 8.6 8 14.6 6.6 19.4 5.4 23.4 2.7 26 0 26s-5.4-2.6-6.6-6.6C-8 14.6-5 8.6 0 1.5Z"
              fill={`url(#${flameId})`}
            />
            <path
              d="M0 11c2.5 3.9 3.6 7.4 2.8 9.9-.6 2-1.6 3.1-2.8 3.1s-2.2-1.1-2.8-3.1c-.8-2.5.3-6 2.8-9.9Z"
              fill={FLAME.core}
            />
            <ellipse cx="0" cy="24.4" rx="1.9" ry="1.1" fill={FLAME.base} opacity="0.55" />
          </g>
        </g>

        {/* Smoke and ember appear only after this candle is blown out. */}
        {!lit && !reducedMotion ? (
          <>
            <motion.circle
              cx="0.3"
              cy="24.8"
              r="1.3"
              fill={FLAME.ember}
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 1.4, ease: "easeOut" }}
            />
            <motion.g
              className="text-inv-muted"
              initial={{ opacity: 0, y: 0 }}
              animate={{ opacity: [0, 0.75, 0], y: -24 }}
              transition={{ duration: 1.9, ease: "easeOut", times: [0, 0.25, 1] }}
            >
              <path
                d="M.3 23c-3-3.4 2.8-5.6.2-9.4-2.4-3.5 2.6-5.8.4-9.6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <path
                d="M1.6 19c1.9-2.1-.9-3.7.9-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
                strokeLinecap="round"
                opacity="0.6"
              />
            </motion.g>
          </>
        ) : null}
      </svg>
    </button>
  );
}
