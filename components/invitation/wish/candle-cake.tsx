"use client";

import { AnimatePresence } from "framer-motion";
import { RotateCcw, Wind } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Celebration } from "@/components/invitation/effects/confetti";
import { legiblePrimaryStyle, usePrefersReducedMotion } from "@/components/invitation/sections";
import { Button } from "@/components/ui";
import { toBnDigits } from "@/lib/bn";
import type { ThemeDefinition } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { Candle, CANDLE_HEIGHT, type CandleColors } from "./candle";
import { SurpriseNote } from "./surprise-note";

/* ------------------------------------------------------------------ *
 * Cake drawing (320 × 262 units). Pure geometry, computed once.
 * ------------------------------------------------------------------ */

const VIEW_W = 320;
const VIEW_H = 262;
const CX = VIEW_W / 2;

const BOTTOM_TIER = { rx: 124, ry: 18, top: 150, base: 202 };
const TOP_TIER = { rx: 86, ry: 13, top: 98, base: 150 };

export const MIN_CANDLES = 1;
export const MAX_CANDLES = 7;

const f = (n: number) => Number(n.toFixed(2));

/** Point on the front half of an ellipse; `k` runs 0 (left) → 1 (right). */
function frontPoint(rx: number, ry: number, cy: number, k: number): [number, number] {
  const t = Math.PI * (1 - k);
  return [f(CX + rx * Math.cos(t)), f(cy + ry * Math.sin(t))];
}

/** A cylinder seen from slightly above, with an elliptical bottom edge. */
function tierPath({ rx, ry, top, base }: typeof BOTTOM_TIER): string {
  return `M${CX - rx} ${top}V${base}A${rx} ${ry} 0 0 0 ${CX + rx} ${base}V${top}Z`;
}

/** Glaze covering a tier's top, running over the front edge in drips of the given lengths. */
function glazePath({ rx, ry, top }: typeof BOTTOM_TIER, drips: readonly number[]): string {
  let d = `M${CX - rx} ${top}`;
  drips.forEach((length, i) => {
    const [xa, ya] = frontPoint(rx, ry, top, i / drips.length);
    const [xb, yb] = frontPoint(rx, ry, top, (i + 1) / drips.length);
    const depth = length * 1.34;
    d += `C${xa} ${f(ya + depth)} ${xb} ${f(yb + depth)} ${xb} ${yb}`;
  });
  return `${d}A${rx} ${ry} 0 0 0 ${CX - rx} ${top}Z`;
}

/** Evenly spaced beads along the front of an ellipse. */
function beads(rx: number, ry: number, cy: number, count: number, inset = 0.04): Array<[number, number]> {
  return Array.from({ length: count }, (_, i) =>
    frontPoint(rx, ry, cy, inset + ((1 - inset * 2) * i) / (count - 1)),
  );
}

const BOTTOM_BODY = tierPath(BOTTOM_TIER);
const TOP_BODY = tierPath(TOP_TIER);
const BOTTOM_GLAZE = glazePath(BOTTOM_TIER, [9, 16, 7, 19, 11, 14, 8, 18, 10, 13]);
const TOP_GLAZE = glazePath(TOP_TIER, [8, 13, 6, 15, 9, 12, 7, 11]);
const BOTTOM_PEARLS = beads(BOTTOM_TIER.rx - 3, BOTTOM_TIER.ry, BOTTOM_TIER.base - 9, 17);
const TOP_PIPING = beads(TOP_TIER.rx, TOP_TIER.ry, TOP_TIER.base - 1, 13, 0.02);

interface CandleSpot {
  x: number;
  /** Where the candle meets the icing. */
  y: number;
  back: boolean;
}

/**
 * Candle positions on the top tier: one row for up to four candles, a
 * staggered double row beyond that so every flame stays easy to tap.
 */
function layoutCandles(count: number): CandleSpot[] {
  if (count <= 4) {
    const gap = count > 1 ? Math.min(44, 120 / (count - 1)) : 0;
    return Array.from({ length: count }, (_, i) => ({
      x: CX + (i - (count - 1) / 2) * gap,
      y: TOP_TIER.top + 2,
      back: false,
    }));
  }
  const span = 128;
  return Array.from({ length: count }, (_, i) => {
    const back = i % 2 === 0;
    return {
      x: CX - span / 2 + (span * i) / (count - 1),
      y: TOP_TIER.top + (back ? -5 : 7),
      back,
    };
  });
}

/** `candle_count` from the form, clamped to what fits on the cake. */
export function clampCandleCount(value: number): number {
  if (!Number.isFinite(value)) return 5;
  return Math.min(MAX_CANDLES, Math.max(MIN_CANDLES, Math.round(value)));
}

/* Colours come from the theme tokens; light and dark themes dress the cake differently. */
const PALETTES = {
  light: {
    cake: "var(--inv-surface)",
    glaze: "var(--inv-primary)",
    glazeLight: "var(--inv-accent-soft)",
    trim: "var(--inv-accent-soft)",
    plate: "var(--inv-accent)",
    candle: { body: "var(--inv-surface)", stripe: "var(--inv-primary)" },
  },
  dark: {
    cake: "var(--inv-ink)",
    glaze: "var(--inv-accent)",
    glazeLight: "var(--inv-accent-soft)",
    trim: "var(--inv-accent-soft)",
    plate: "var(--inv-muted)",
    candle: { body: "var(--inv-ink)", stripe: "var(--inv-accent)" },
  },
} satisfies Record<"light" | "dark", Record<string, string | CandleColors>>;

function CakeDrawing({ tone }: { tone: "light" | "dark" }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const shadeId = `${uid}-shade`;
  const sheenId = `${uid}-sheen`;
  const colors = PALETTES[tone];

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="absolute inset-0 size-full overflow-visible"
    >
      <defs>
        {/* Rounded-cylinder shading laid over the flat token colours. */}
        <linearGradient id={shadeId} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.2" />
          <stop offset="0.22" stopColor="#000" stopOpacity="0.02" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0.04" />
          <stop offset="1" stopColor="#000" stopOpacity="0.24" />
        </linearGradient>
        <radialGradient id={sheenId} cx="0.38" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Cake stand */}
      <ellipse cx={CX} cy="252" rx="44" ry="7" fill={colors.plate} />
      <ellipse cx={CX} cy="252" rx="44" ry="7" fill="#000" opacity="0.22" />
      <path d={`M${CX - 22} 228L${CX - 32} 251H${CX + 32}L${CX + 22} 228Z`} fill={colors.plate} />
      <path d={`M${CX - 22} 228L${CX - 32} 251H${CX + 32}L${CX + 22} 228Z`} fill={`url(#${shadeId})`} />
      <ellipse cx={CX} cy="225" rx="148" ry="17" fill={colors.plate} />
      <ellipse cx={CX} cy="225" rx="148" ry="17" fill="#000" opacity="0.2" />
      <ellipse cx={CX} cy="220" rx="148" ry="17" fill={colors.plate} />
      <ellipse cx={CX} cy="220" rx="140" ry="14" fill="#fff" opacity="0.14" />

      {/* Bottom tier */}
      <path d={BOTTOM_BODY} fill={colors.cake} />
      <path d={BOTTOM_BODY} fill={`url(#${shadeId})`} />
      <path d={BOTTOM_GLAZE} fill={colors.glaze} />
      <path d={BOTTOM_GLAZE} fill={`url(#${shadeId})`} opacity="0.7" />
      <ellipse cx={CX - 20} cy={BOTTOM_TIER.top - 2} rx="78" ry="8" fill={`url(#${sheenId})`} />
      {BOTTOM_PEARLS.map(([x, y]) => (
        <circle key={`p-${x}`} cx={x} cy={y} r="2.6" fill={colors.trim} />
      ))}

      {/* Top tier */}
      <path d={TOP_BODY} fill={colors.cake} />
      <path d={TOP_BODY} fill={`url(#${shadeId})`} />
      {TOP_PIPING.map(([x, y]) => (
        <circle key={`t-${x}`} cx={x} cy={y} r="3.6" fill={colors.glazeLight} />
      ))}
      <path d={TOP_GLAZE} fill={colors.glaze} />
      <path d={TOP_GLAZE} fill={`url(#${shadeId})`} opacity="0.7" />
      <ellipse cx={CX - 14} cy={TOP_TIER.top - 2} rx="52" ry="6" fill={`url(#${sheenId})`} />
    </svg>
  );
}

/* ------------------------------------------------------------------ *
 * Interactive cake
 * ------------------------------------------------------------------ */

/** Pending timeouts that are all cleared together (sequenced blowing, scroll nudges). */
class TimerBag {
  private timers = new Set<ReturnType<typeof setTimeout>>();

  schedule(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, ms);
    this.timers.add(timer);
  }

  clear(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }
}

/** Gap between candles when they are blown out one after another. */
const SEQUENCE_STEP_MS = 280;

export interface CandleCakeProps {
  /** `content.wish.candle_count` (clamped to 1–7). */
  count: number;
  /** `content.wish.surprise_note`; a warm default line is used when empty. */
  surpriseNote: string;
  /** Status line once every candle is out; `""` keeps the default line. */
  surpriseLead: string;
  /** Formal address ("আপনি"): changes the note's heading and default text. */
  formal: boolean;
  senderName: string;
  theme: ThemeDefinition;
  className?: string;
}

/**
 * The birthday cake with candles to blow out. Tap a candle to blow it out,
 * or "ফুঁ দিন" to blow the rest out one by one; when the last flame dies the
 * page celebrates and the hidden surprise note opens. "আবার জ্বালান" relights
 * everything to play again. Works fully offline (studio preview included).
 */
export function CandleCake({
  count,
  surpriseNote,
  surpriseLead,
  formal,
  senderName,
  theme,
  className,
}: CandleCakeProps) {
  const reducedMotion = usePrefersReducedMotion();
  const total = clampCandleCount(count);
  const full = (1 << total) - 1;
  const spots = layoutCandles(total);
  const palette = PALETTES[theme.tone];

  // Bitmask of blown-out candles. The ref mirrors it for event handlers and timers.
  const [blown, setBlown] = useState(0);
  const [touched, setTouched] = useState(false);
  const blownRef = useRef(0);
  const noteRef = useRef<HTMLDivElement>(null);
  const [timers] = useState(() => new TimerBag());
  const [celebration] = useState(() => new Celebration());

  // Stop sequences and confetti when the section unmounts or its route is hidden.
  useEffect(
    () => () => {
      timers.clear();
      celebration.stop();
    },
    [timers, celebration],
  );

  const outMask = blown & full;
  let outCount = 0;
  for (let i = 0; i < total; i += 1) if (outMask & (1 << i)) outCount += 1;
  const litCount = total - outCount;
  const allOut = outMask === full;

  const commit = (next: number) => {
    const wasAllOut = (blownRef.current & full) === full;
    blownRef.current = next;
    setBlown(next);
    setTouched(true);
    if (!wasAllOut && (next & full) === full) {
      celebration.fire(theme.confetti, { reducedMotion });
      // Bring the opened note into view once it has started to rise.
      timers.schedule(reducedMotion ? 60 : 650, () => {
        noteRef.current?.scrollIntoView?.({
          block: "nearest",
          behavior: reducedMotion ? "auto" : "smooth",
        });
      });
    }
  };

  const blow = (index: number) => {
    const bit = 1 << index;
    if (blownRef.current & bit) return;
    commit(blownRef.current | bit);
  };

  const blowAll = () => {
    timers.clear();
    if (reducedMotion) {
      commit(blownRef.current | full);
      return;
    }
    const remaining = spots.map((_, i) => i).filter((i) => !(blownRef.current & (1 << i)));
    remaining.forEach((index, step) => {
      if (step === 0) blow(index);
      else timers.schedule(step * SEQUENCE_STEP_MS, () => blow(index));
    });
  };

  const relight = () => {
    timers.clear();
    celebration.stop();
    blownRef.current = 0;
    setBlown(0);
    setTouched(true);
  };

  let status: string;
  if (!touched) status = "মোমবাতিতে আলতো করে ছুঁয়ে দিন — একটা একটা করে নিভে যাবে।";
  else if (allOut) status = surpriseLead.trim() || "সব মোমবাতি নিভে গেছে! নিচে একটা ছোট্ট চমক খুলে গেছে।";
  else if (outCount === 0) status = "মোমবাতিগুলো আবার জ্বলে উঠেছে। চোখ বন্ধ করুন, আরেকবার উইশ করুন!";
  else status = `${toBnDigits(outCount)}টি নিভেছে, জ্বলছে আর ${toBnDigits(litCount)}টি।`;

  return (
    <div className={cn("relative flex flex-col items-center", className)}>
      <div className="relative w-full max-w-[22rem] sm:max-w-[25rem]">
        {/* Warm candlelight that fades as the flames go out. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[-30%] left-1/2 aspect-square w-[135%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_196_104/0.42),rgb(255_196_104/0.12)_48%,transparent)] transition-opacity duration-1000"
          style={{ opacity: litCount / total }}
        />
        <div className="relative" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
          <CakeDrawing tone={theme.tone} />
          {spots.map((spot, index) => (
            <Candle
              key={index}
              index={index}
              lit={!(outMask & (1 << index))}
              onBlow={blow}
              colors={palette.candle}
              reducedMotion={reducedMotion}
              back={spot.back}
              style={{
                left: `${(spot.x / VIEW_W) * 100}%`,
                top: `${((spot.y + 2 - CANDLE_HEIGHT) / VIEW_H) * 100}%`,
                height: `${(CANDLE_HEIGHT / VIEW_H) * 100}%`,
                width: "max(2.75rem, 11%)",
              }}
            />
          ))}
        </div>
      </div>

      <p
        aria-live="polite"
        className="mt-8 min-h-[3.6em] max-w-[22rem] text-center font-serif text-[1.05rem] leading-[1.8] text-balance text-inv-muted"
      >
        {status}
      </p>

      <div ref={noteRef} className="w-full scroll-mb-28">
        <AnimatePresence>
          {allOut ? (
            <SurpriseNote
              key="surprise"
              note={surpriseNote}
              formal={formal}
              senderName={senderName}
              theme={theme}
              reducedMotion={reducedMotion}
            />
          ) : null}
        </AnimatePresence>
      </div>

      <div style={legiblePrimaryStyle(theme)} className={cn("flex justify-center", allOut ? "mt-8" : "mt-4")}>
        {allOut ? (
          <Button
            type="button"
            tone="inv"
            variant="ghost"
            size="md"
            leftIcon={<RotateCcw aria-hidden="true" />}
            onClick={relight}
          >
            আবার জ্বালান
          </Button>
        ) : (
          <Button
            type="button"
            tone="inv"
            variant="primary"
            size="lg"
            leftIcon={<Wind aria-hidden="true" />}
            onClick={blowAll}
            className="min-w-44"
          >
            ফুঁ দিন
          </Button>
        )}
      </div>
    </div>
  );
}
