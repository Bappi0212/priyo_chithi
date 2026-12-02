"use client";

import { motion } from "framer-motion";
import { useId } from "react";
import { epochMsToDhakaYmd, getCountdownParts, toBnDigits } from "@/lib/bn";
import { useNow } from "@/lib/hooks/use-now";
import { cn } from "@/lib/utils";
import { Reveal, usePrefersReducedMotion } from "./reveal";

export type CountdownVariant = "tiles" | "rings" | "inline";

export interface CountdownProps {
  /** Epoch ms to count down to (`getCountdownTargetMs(invitation)`). `null` renders nothing. */
  targetMs: number | null;
  variant?: CountdownVariant;
  /** Line above the numbers. */
  title?: string;
  /** Shown on the day itself, once the moment has arrived. */
  doneTitle?: string;
  /** Shown once the day has passed. */
  afterTitle?: string;
  /** Wrap in a reveal-on-scroll animation (default `true`). */
  reveal?: boolean;
  className?: string;
}

const UNITS = [
  { key: "days", label: "দিন", ring: 100 },
  { key: "hours", label: "ঘণ্টা", ring: 24 },
  { key: "minutes", label: "মিনিট", ring: 60 },
  { key: "seconds", label: "সেকেন্ড", ring: 60 },
] as const;

type UnitKey = (typeof UNITS)[number]["key"];
type Values = Record<UnitKey, number>;

/** After the start time the page still says "the moment is here" for this long. */
const ON_THE_DAY_GRACE_MS = 12 * 60 * 60 * 1000;

function pad(value: number): string {
  return toBnDigits(String(value).padStart(2, "0"));
}

/** "৩৫ দিন ১২ ঘণ্টা ৪ মিনিট" — the screen-reader summary, minute precision. */
function describe(values: Values): string {
  const parts: string[] = [];
  if (values.days > 0) parts.push(`${toBnDigits(values.days)} দিন`);
  if (values.hours > 0) parts.push(`${toBnDigits(values.hours)} ঘণ্টা`);
  parts.push(`${toBnDigits(values.minutes)} মিনিট`);
  return parts.join(" ");
}

function Digits({ value, animate }: { value: string; animate: boolean }) {
  if (!animate) return <>{value}</>;
  return (
    <motion.span
      key={value}
      className="inline-block"
      initial={{ opacity: 0.35, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {value}
    </motion.span>
  );
}

function Tiles({ values, ready, animate }: { values: Values; ready: boolean; animate: boolean }) {
  return (
    <ol className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3">
      {UNITS.map((unit) => (
        <li
          key={unit.key}
          className="relative flex min-w-0 flex-col items-center rounded-2xl border border-inv-line bg-inv-surface/80 px-1 pt-3 pb-2.5 shadow-[0_14px_28px_-24px_color-mix(in_oklab,var(--inv-primary-deep)_70%,transparent)] sm:pt-4 sm:pb-3"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-[0.8rem] border border-inv-line/60"
          />
          <span className="font-serif text-[2rem] leading-[1.45] font-semibold text-inv-primary tabular-nums sm:text-[2.5rem]">
            <Digits value={ready ? pad(values[unit.key]) : "০০"} animate={animate} />
          </span>
          <span className="text-[15px] leading-[1.6] text-inv-muted">{unit.label}</span>
        </li>
      ))}
    </ol>
  );
}

const RING_RADIUS = 44;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function Rings({ values, ready, animate }: { values: Values; ready: boolean; animate: boolean }) {
  return (
    <ol className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-4">
      {UNITS.map((unit) => {
        const value = values[unit.key];
        const progress = ready ? Math.min(1, value / unit.ring) : 0;
        return (
          <li key={unit.key} className="flex min-w-0 flex-col items-center gap-1.5">
            <span className="relative grid aspect-square w-full max-w-[5.5rem] place-items-center">
              <svg
                viewBox="0 0 100 100"
                aria-hidden="true"
                className="absolute inset-0 size-full -rotate-90 overflow-visible"
              >
                <circle cx="50" cy="50" r={RING_RADIUS} fill="none" strokeWidth="1.5" className="stroke-inv-line" />
                <circle
                  cx="50"
                  cy="50"
                  r={RING_RADIUS}
                  fill="none"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={RING_LENGTH}
                  strokeDashoffset={RING_LENGTH * (1 - progress)}
                  className="stroke-inv-accent"
                />
                <circle cx="50" cy="50" r="38" fill="none" strokeWidth="0.75" strokeDasharray="1 3.2" className="stroke-inv-accent opacity-60" />
              </svg>
              <span className="relative font-serif text-[1.65rem] leading-[1.45] font-semibold text-inv-ink tabular-nums sm:text-[2rem]">
                <Digits value={ready ? pad(value) : "০০"} animate={animate} />
              </span>
            </span>
            <span className="text-[15px] leading-[1.6] text-inv-muted">{unit.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Inline({ values, ready }: { values: Values; ready: boolean }) {
  return (
    <p className="flex flex-wrap items-baseline justify-center gap-x-1.5 gap-y-1 font-serif text-lg leading-[1.8] text-inv-ink">
      {UNITS.map((unit, index) => (
        <span key={unit.key} className="inline-flex items-baseline gap-1">
          {index > 0 ? (
            <span aria-hidden="true" className="me-1 text-inv-accent">
              ·
            </span>
          ) : null}
          <span className="inline-block min-w-[1.35em] text-center text-[1.4rem] font-semibold text-inv-primary tabular-nums">
            {ready ? pad(values[unit.key]) : "০০"}
          </span>
          <span className="text-base text-inv-muted">{unit.label}</span>
        </span>
      ))}
    </p>
  );
}

/**
 * Live countdown to the main event with Bengali numerals.
 *
 * Prerendered (and during hydration) it shows `০০` placeholders in exactly
 * the same boxes, so nothing shifts when the real numbers arrive. The
 * ticking digits are hidden from screen readers; a minute-precision summary
 * is exposed instead.
 */
export function Countdown({
  targetMs,
  variant = "tiles",
  title = "শুভক্ষণ আসতে বাকি",
  doneTitle = "শুভক্ষণ এসে গেছে",
  afterTitle = "আপনাদের ভালোবাসা ও শুভকামনার জন্য আন্তরিক কৃতজ্ঞতা",
  reveal = true,
  className,
}: CountdownProps) {
  const titleId = useId();
  const now = useNow(1000);
  const minuteNow = useNow(60_000);
  const reduced = usePrefersReducedMotion();

  if (targetMs === null) return null;

  const ready = now !== null;
  const parts = getCountdownParts(targetMs, now ?? 0);
  const values: Values = ready
    ? { days: parts.days, hours: parts.hours, minutes: parts.minutes, seconds: parts.seconds }
    : { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const done = now !== null && parts.done;
  const onTheDay =
    now !== null &&
    done &&
    (now - targetMs < ON_THE_DAY_GRACE_MS ||
      epochMsToDhakaYmd(now) === epochMsToDhakaYmd(targetMs));

  const summary =
    minuteNow === null
      ? ""
      : minuteNow >= targetMs
        ? ""
        : `${title}: ${describe(getCountdownParts(targetMs, minuteNow))}`;

  const Wrapper = reveal ? Reveal : "div";

  if (done) {
    return (
      <Wrapper className={cn("flex flex-col items-center text-center", className)}>
        <div role="status" className="flex flex-col items-center gap-2">
          <span aria-hidden="true" className="h-px w-16 bg-linear-to-r from-transparent via-inv-accent to-transparent" />
          <p
            className={cn(
              "max-w-md font-serif leading-[1.6] font-semibold text-balance text-inv-primary",
              onTheDay ? "text-2xl sm:text-[1.75rem]" : "text-xl sm:text-2xl",
            )}
          >
            {onTheDay ? doneTitle : afterTitle}
          </p>
          {onTheDay ? (
            <p className="text-base leading-[1.8] text-inv-muted">আজই সেই প্রতীক্ষিত দিন</p>
          ) : null}
          <span aria-hidden="true" className="h-px w-16 bg-linear-to-r from-transparent via-inv-accent to-transparent" />
        </div>
      </Wrapper>
    );
  }

  const animate = ready && !reduced;

  return (
    <Wrapper className={cn("flex flex-col items-center text-center", className)}>
      <div role="group" aria-labelledby={titleId} className="flex w-full flex-col items-center gap-4">
        <p id={titleId} className="font-serif text-lg leading-[1.7] font-semibold text-inv-ink">
          {title}
        </p>
        <div aria-hidden="true" className="flex w-full justify-center">
          {variant === "rings" ? (
            <Rings values={values} ready={ready} animate={animate} />
          ) : variant === "inline" ? (
            <Inline values={values} ready={ready} />
          ) : (
            <Tiles values={values} ready={ready} animate={animate} />
          )}
        </div>
        <p role="timer" aria-live="off" className="sr-only">
          {summary}
        </p>
      </div>
    </Wrapper>
  );
}
