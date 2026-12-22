"use client";

import { motion, type Transition, type Variants } from "framer-motion";
import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { WaxSeal } from "@/components/brand";
import { CoupleMonogram } from "@/components/art";
import {
  AlponaCorner,
  BalloonCluster,
  ConfettiScatter,
  FloralCorner,
  RoseSprig,
  SparkleMotif,
  StarField,
  ThemeOrnament,
} from "@/components/ornaments";
import { toBnDigits } from "@/lib/bn";
import { BRAND } from "@/lib/constants";
import { getEnvelopeCopy } from "@/lib/invitation";
import type { ThemeDefinition } from "@/lib/themes";
import type { PublicInvitation } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface EnvelopeIntroProps {
  invitation: PublicInvitation;
  theme: ThemeDefinition;
  /** Fired synchronously inside the click / key gesture (start audio here). */
  onOpen: () => void;
  /** Fired once the opening animation has finished and the scene is gone. */
  onOpened: () => void;
  /** Replace the choreography with a 400ms cross-fade. */
  reducedMotion?: boolean;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ *
 * Scene treatment per theme
 * ------------------------------------------------------------------ */

type Scene = "rich" | "confetti" | "stars" | "rose";

function getScene(theme: ThemeDefinition): Scene {
  switch (theme.ornament) {
    case "alpona":
    case "floral":
      return "rich";
    case "confetti":
      return "confetti";
    case "stars":
      return "stars";
    case "rose":
      return "rose";
  }
}

const GROUND: Record<Scene, string> = {
  rich: "radial-gradient(120% 68% at 50% 47%, var(--inv-primary) 0%, var(--inv-primary-deep) 74%)",
  confetti:
    "radial-gradient(95% 62% at 50% 46%, var(--inv-surface) 0%, var(--inv-base) 52%, var(--inv-base-2) 100%)",
  stars: "radial-gradient(115% 72% at 50% 42%, var(--inv-base-2) 0%, var(--inv-base) 72%)",
  rose: "radial-gradient(100% 70% at 50% 44%, var(--inv-surface) 0%, var(--inv-base) 48%, var(--inv-base-2) 100%)",
};

const TEXT: Record<Scene, { eyebrow: string; name: string; hint: string; quiet: string; ring: string }> = {
  rich: {
    eyebrow: "text-inv-accent-soft",
    name: "text-inv-on-primary",
    hint: "text-inv-on-primary/80",
    quiet: "text-inv-accent-soft/80",
    ring: "focus-visible:outline-inv-accent-soft",
  },
  confetti: {
    eyebrow: "text-inv-primary-deep",
    name: "text-inv-ink",
    hint: "text-inv-muted",
    quiet: "text-inv-muted",
    ring: "focus-visible:outline-inv-primary",
  },
  stars: {
    eyebrow: "text-inv-accent",
    name: "text-inv-ink",
    hint: "text-inv-muted",
    quiet: "text-inv-muted",
    ring: "focus-visible:outline-inv-accent",
  },
  rose: {
    eyebrow: "text-inv-primary-deep",
    name: "text-inv-ink",
    hint: "text-inv-muted",
    quiet: "text-inv-muted",
    ring: "focus-visible:outline-inv-primary",
  },
};

/** Large name that steps down for long names so it never overflows at 375px. */
function nameSizeClass(name: string): string {
  const length = Array.from(name).length;
  if (length <= 10) return "text-[2.6rem] sm:text-5xl";
  if (length <= 16) return "text-[2.2rem] sm:text-[2.75rem]";
  if (length <= 24) return "text-[1.85rem] sm:text-[2.3rem]";
  if (length <= 36) return "text-[1.55rem] sm:text-[1.95rem]";
  return "text-[1.3rem] sm:text-[1.6rem]";
}

/** Miniature name on the letter card inside the envelope. */
function letterNameClass(name: string): string {
  const length = Array.from(name).length;
  if (length <= 12) return "text-[1.15rem] sm:text-[1.3rem]";
  if (length <= 22) return "text-[0.95rem] sm:text-[1.05rem]";
  return "text-[0.8rem] sm:text-[0.9rem]";
}

function SceneBackdrop({ scene, theme }: { scene: Scene; theme: ThemeDefinition }) {
  switch (scene) {
    case "rich": {
      const Corner = theme.ornament === "floral" ? FloralCorner : AlponaCorner;
      const size = theme.ornament === "floral" ? "clamp(120px, 13vw, 190px)" : "clamp(104px, 11vw, 170px)";
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <ThemeOrnament ornament={theme.ornament} tone="dark" placement="backdrop" />
          <div className="absolute inset-3 border border-inv-accent/35 sm:inset-5" />
          <div className="absolute inset-[18px] border border-inv-accent/15 sm:inset-[26px]" />
          <div className="absolute inset-[22px] text-inv-accent-soft/75 sm:inset-8">
            <Corner size={size} className="absolute top-0 left-0" />
            <Corner size={size} className="absolute top-0 right-0 -scale-x-100" />
            <Corner size={size} className="absolute bottom-0 left-0 -scale-y-100" />
            <Corner size={size} className="absolute right-0 bottom-0 -scale-100" />
          </div>
        </div>
      );
    }
    case "confetti":
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <ConfettiScatter count={38} seed={5} className="opacity-90" />
          <div className="absolute -top-2 -right-3 text-inv-muted/70 sm:top-6 sm:right-10">
            <BalloonCluster size={92} className="animate-float" />
          </div>
          <div className="absolute bottom-16 -left-4 text-inv-muted/60 sm:bottom-12 sm:left-10">
            <BalloonCluster size={72} className="-scale-x-100 animate-float [animation-delay:1.8s]" />
          </div>
        </div>
      );
    case "stars":
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <StarField count={64} seed={19} className="text-inv-accent-soft" />
          <div
            className="absolute inset-x-0 top-[30%] h-[45%]"
            style={{
              background:
                "radial-gradient(50% 50% at 50% 50%, color-mix(in srgb, var(--inv-accent) 16%, transparent), transparent 70%)",
            }}
          />
        </div>
      );
    case "rose":
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <ThemeOrnament ornament="rose" tone={theme.tone} placement="backdrop" seed={3} />
          <div className="absolute -top-3 -left-4 text-inv-primary/55 sm:top-4 sm:left-8">
            <RoseSprig size={118} className="rotate-[148deg]" />
          </div>
          <div className="absolute -right-4 -bottom-2 text-inv-primary/50 sm:right-8 sm:bottom-6">
            <RoseSprig size={104} className="-rotate-[32deg]" />
          </div>
        </div>
      );
  }
}

/* ------------------------------------------------------------------ *
 * Seal glyph
 * ------------------------------------------------------------------ */

function firstLetter(value: string): string {
  return Array.from(value.trim())[0] ?? "";
}

function HeartGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
      <path
        d="M12 20.2s-7.4-4.6-7.4-10A4.1 4.1 0 0 1 12 7.8a4.1 4.1 0 0 1 7.4 2.4c0 5.4-7.4 10-7.4 10Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
    </svg>
  );
}

function SealGlyph({ invitation }: { invitation: PublicInvitation }): ReactNode {
  const { content } = invitation;
  if (invitation.type === "wedding") {
    const first = firstLetter(content.wedding.groom.name_bn);
    const second = firstLetter(content.wedding.bride.name_bn);
    if (first && second) return <CoupleMonogram first={first} second={second} size={17} />;
    if (first || second) return <span className="text-[1.05em] font-semibold">{first || second}</span>;
    return <HeartGlyph />;
  }
  if (invitation.type === "birthday_invite") {
    const age = content.birthday.age;
    if (age !== null && age > 0 && age < 1000) {
      return (
        <span className={cn("leading-[1.35] font-bold", age >= 100 ? "text-[0.68em]" : "text-[0.95em]")}>
          {toBnDigits(age)}
        </span>
      );
    }
    return <SparkleMotif size={28} rays />;
  }
  return <HeartGlyph />;
}

/* ------------------------------------------------------------------ *
 * Envelope paper
 * ------------------------------------------------------------------ */

const lighten = (amount: number, token = "--inv-envelope") =>
  `color-mix(in srgb, var(${token}) ${100 - amount}%, white)`;
const darken = (amount: number, token = "--inv-envelope") =>
  `color-mix(in srgb, var(${token}) ${100 - amount}%, black)`;

const FLAP_TIP = 56; // % of the envelope height
const FLAP_CLIP = `polygon(0 0, 100% 0, 50% ${FLAP_TIP}%)`;
/* The inside face is flipped by its own rotateX(180deg), so its triangle is drawn upside down. */
const FLAP_INSIDE_CLIP = `polygon(0 100%, 100% 100%, 50% ${100 - FLAP_TIP}%)`;

const PAPER = {
  back: {
    background: `linear-gradient(180deg, ${darken(8, "--inv-envelope-deep")} 0%, var(--inv-envelope-deep) 55%, ${darken(18, "--inv-envelope-deep")} 100%)`,
  },
  left: {
    clipPath: "polygon(0 0, 52% 58%, 0 100%)",
    background: `linear-gradient(98deg, ${lighten(12)} 0%, var(--inv-envelope) 50%, ${darken(14)} 100%)`,
  },
  right: {
    clipPath: "polygon(100% 0, 48% 58%, 100% 100%)",
    background: `linear-gradient(262deg, ${lighten(6)} 0%, var(--inv-envelope) 50%, ${darken(16)} 100%)`,
  },
  bottom: {
    clipPath: "polygon(0 100%, 50% 46%, 100% 100%)",
    background: `linear-gradient(0deg, ${darken(6)} 0%, var(--inv-envelope) 40%, ${lighten(14)} 100%)`,
  },
  flapFront: {
    clipPath: FLAP_CLIP,
    background: `linear-gradient(180deg, ${lighten(16)} 0%, var(--inv-envelope) 38%, ${darken(4, "--inv-envelope-deep")} 100%)`,
  },
  flapInside: {
    clipPath: FLAP_INSIDE_CLIP,
    transform: "rotateX(180deg)",
    background: `linear-gradient(0deg, var(--inv-envelope-deep) 0%, ${darken(22, "--inv-envelope-deep")} 100%)`,
  },
  flapShadow: {
    clipPath: `polygon(0 0, 100% 0, 50% ${FLAP_TIP + 6}%)`,
    background: "linear-gradient(180deg, transparent 25%, rgb(0 0 0 / 0.45) 100%)",
  },
  bottomShadow: {
    clipPath: "polygon(0 100%, 50% 42%, 100% 100%)",
    background: "rgb(0 0 0 / 0.2)",
  },
} satisfies Record<string, CSSProperties>;

const SEAL_SIZE = 84;

const FACE = "absolute inset-0 [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";

/* ------------------------------------------------------------------ *
 * Choreography (≈2.2s): seal presses and splits → flap opens in 3D →
 * letter slides up → the scene lifts away.
 * ------------------------------------------------------------------ */

function delayed(delay: number, duration: number): Transition {
  return { delay, duration, ease: EASE };
}

const MOTION = {
  scene: {
    closed: { opacity: 1, y: 0 },
    open: { opacity: 0, y: -24, transition: delayed(1.62, 0.6) },
  },
  sceneReduced: {
    closed: { opacity: 1 },
    open: { opacity: 0, transition: { duration: 0.4, ease: "easeOut" } },
  },
  copy: {
    closed: { opacity: 1, y: 0 },
    open: { opacity: 0, y: -14, transition: delayed(0.05, 0.5) },
  },
  caption: {
    closed: { opacity: 1 },
    open: { opacity: 0, transition: delayed(0, 0.3) },
  },
  envelope: {
    closed: { y: 0, scale: 1 },
    open: { y: 34, scale: 1.02, transition: delayed(1.05, 0.85) },
  },
  seal: {
    closed: { scale: 1 },
    open: {
      scale: [1, 0.86, 1.04],
      transition: { duration: 0.34, times: [0, 0.45, 1], ease: "easeOut" },
    },
  },
  halo: {
    closed: { opacity: 1 },
    open: { opacity: 0, transition: { duration: 0.18 } },
  },
  sealLeft: {
    closed: { x: 0, y: 0, rotate: 0, opacity: 1 },
    open: { x: -16, y: 26, rotate: -22, opacity: 0, transition: delayed(0.26, 0.62) },
  },
  sealRight: {
    closed: { x: 0, y: 0, rotate: 0, opacity: 1 },
    open: { x: 16, y: 30, rotate: 20, opacity: 0, transition: delayed(0.26, 0.62) },
  },
  flap: {
    closed: { rotateX: 0, zIndex: 30 },
    open: {
      rotateX: 180,
      zIndex: 5,
      transition: {
        rotateX: delayed(0.42, 0.82),
        // Once past vertical, the flap drops behind the letter.
        zIndex: { delay: 0.8, duration: 0 },
      },
    },
  },
  flapShadow: {
    closed: { opacity: 1 },
    open: { opacity: 0, transition: delayed(0.42, 0.35) },
  },
  letter: {
    closed: { y: "0%" },
    open: { y: "-58%", transition: delayed(1.08, 0.86) },
  },
} satisfies Record<string, Variants>;

/* ------------------------------------------------------------------ *
 * Component
 * ------------------------------------------------------------------ */

/**
 * The closed envelope that greets every guest. Covers the viewport until
 * the wax seal is pressed, then opens and lifts away to reveal the page.
 * Paints fully from server HTML; JavaScript only adds the opening.
 */
export function EnvelopeIntro({
  invitation,
  theme,
  onOpen,
  onOpened,
  reducedMotion = false,
}: EnvelopeIntroProps) {
  const [opening, setOpening] = useState(false);
  const startedRef = useRef(false);
  const hintId = useId();
  const nameId = useId();

  const copy = getEnvelopeCopy(invitation);
  const scene = getScene(theme);
  const text = TEXT[scene];
  const name = copy.name;
  const detail = copy.detail.trim();
  const motionOn = !reducedMotion;
  const v = <K extends keyof typeof MOTION>(key: K) => (motionOn ? MOTION[key] : undefined);

  const open = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    setOpening(true);
    onOpen();
  };

  return (
    <motion.section
      data-envelope=""
      aria-labelledby={nameId}
      initial={false}
      animate={opening ? "open" : "closed"}
      variants={motionOn ? MOTION.scene : MOTION.sceneReduced}
      onAnimationComplete={(definition) => {
        if (definition === "open") onOpened();
      }}
      className={cn(
        "fixed inset-0 z-[60] overflow-x-hidden overflow-y-auto overscroll-contain",
        opening && "pointer-events-none",
      )}
      style={{ background: GROUND[scene] }}
    >
      <div aria-hidden="true" className="bg-paper pointer-events-none absolute inset-0 opacity-70" />
      <SceneBackdrop scene={scene} theme={theme} />

      <div className="relative mx-auto flex min-h-full w-full max-w-xl flex-col items-center px-6 pt-[max(3.5rem,calc(env(safe-area-inset-top)+2.5rem))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center sm:pt-16">
        <div className="flex flex-1 flex-col items-center justify-center gap-9 sm:gap-11">
          {/* Copy */}
          <motion.div variants={v("copy")} className="flex w-full max-w-[22rem] flex-col items-center sm:max-w-md">
            <p className={cn("font-serif text-base leading-[1.7] sm:text-lg", text.eyebrow)}>{copy.eyebrow}</p>
            <h1
              id={nameId}
              className={cn(
                "mt-1.5 max-w-full font-serif leading-[1.42] font-semibold [overflow-wrap:anywhere] text-balance",
                nameSizeClass(name),
                text.name,
              )}
            >
              {name}
            </h1>
            {detail ? (
              <p
                className={cn(
                  "mt-1 flex max-w-full items-center justify-center gap-3 font-serif text-[1.02rem] leading-[1.7] tracking-[0.04em] opacity-80 sm:text-[1.1rem]",
                  text.name,
                )}
              >
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-linear-to-r from-transparent to-current opacity-60" />
                <span className="min-w-0 text-balance [overflow-wrap:anywhere]">{detail}</span>
                <span aria-hidden="true" className="h-px w-6 shrink-0 bg-linear-to-l from-transparent to-current opacity-60" />
              </p>
            ) : null}
            <div className="mx-auto mt-3 flex w-full max-w-[15rem] justify-center opacity-90">
              <ThemeOrnament
                ornament={theme.ornament}
                tone={theme.tone}
                placement="divider"
                className={scene === "rich" ? "text-inv-accent-soft" : undefined}
              />
            </div>
            <p id={hintId} className={cn("mt-3 text-base leading-[1.75] sm:text-[17px]", text.hint)}>
              {copy.hint}
            </p>
          </motion.div>

          {/* Envelope */}
          <motion.div
            variants={v("envelope")}
            className="relative"
            style={{ width: "clamp(232px, min(84vw, 400px, calc((100svh - 340px) * 1.5)), 400px)" }}
          >
            <div
              onClick={open}
              className="relative aspect-[3/2] w-full cursor-pointer"
              style={{ perspective: "1100px" }}
            >
              {/* Soft ground shadow */}
              <div
                aria-hidden="true"
                className="absolute inset-x-[4%] -bottom-5 h-10 rounded-[50%] bg-black/30 blur-xl"
              />

              {/* Back panel — the inside of the envelope */}
              <div aria-hidden="true" className="absolute inset-0 z-0 rounded-[6px]" style={PAPER.back} />

              {/* Letter card */}
              <motion.div
                aria-hidden="true"
                variants={v("letter")}
                className="absolute inset-x-[6%] top-[4%] bottom-[5%] z-10 rounded-[3px] bg-inv-surface shadow-[0_-6px_18px_-10px_rgb(0_0_0/0.35)]"
              >
                <div className="bg-paper absolute inset-0 rounded-[3px] opacity-60" />
                <div className="absolute inset-[6px] rounded-[2px] border border-inv-line" />
                <div className="relative flex flex-col items-center px-[9%] pt-[7%] text-center">
                  <span className="font-serif text-[0.7rem] leading-[1.6] text-inv-accent sm:text-xs">
                    {copy.eyebrow}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 line-clamp-2 py-0.5 font-serif leading-[1.45] font-semibold text-inv-primary [overflow-wrap:anywhere]",
                      letterNameClass(name),
                    )}
                  >
                    {name}
                  </span>
                  <span className="mt-1.5 flex w-1/2 items-center gap-1.5 text-inv-accent">
                    <span className="h-px flex-1 bg-current opacity-60" />
                    <SparkleMotif size={9} />
                    <span className="h-px flex-1 bg-current opacity-60" />
                  </span>
                </div>
              </motion.div>

              {/* Front pocket */}
              <div aria-hidden="true" className="absolute inset-0 z-20 overflow-hidden">
                <div className="absolute inset-0" style={PAPER.left}>
                  <div className="bg-paper absolute inset-0 opacity-60" />
                </div>
                <div className="absolute inset-0" style={PAPER.right}>
                  <div className="bg-paper absolute inset-0 opacity-60" />
                </div>
                {/* The bottom fold lifts slightly off the side folds */}
                <div className="absolute inset-0 blur-[3px]">
                  <div className="absolute inset-0 -translate-y-[2px]" style={PAPER.bottomShadow} />
                </div>
                <div className="absolute inset-0" style={PAPER.bottom}>
                  <div className="bg-paper absolute inset-0 opacity-60" />
                </div>
                <svg
                  viewBox="0 0 300 200"
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full overflow-visible text-inv-accent"
                >
                  <path
                    d="M0 200 L150 92 L300 200"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.7"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d="M0 0 L0 200 L300 200 L300 0"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.6"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </div>

              {/* Shadow the closed flap casts on the pocket */}
              <motion.div
                aria-hidden="true"
                variants={v("flapShadow")}
                className="absolute inset-0 z-[25] blur-[4px]"
              >
                <div className="absolute inset-0 translate-y-[4px]" style={PAPER.flapShadow} />
              </motion.div>

              {/* Top flap, hinged on the top edge */}
              <motion.div
                aria-hidden="true"
                variants={v("flap")}
                className="absolute inset-0"
                style={{ originY: 0, transformStyle: "preserve-3d", zIndex: 30 }}
              >
                <div className={FACE} style={PAPER.flapFront}>
                  <div className="bg-paper absolute inset-0 opacity-60" />
                  <svg
                    viewBox="0 0 300 200"
                    preserveAspectRatio="none"
                    className="absolute inset-0 size-full text-inv-accent"
                  >
                    <path
                      d="M0 0 L150 112 L300 0"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.85"
                      strokeWidth="2"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d="M18 0 L150 98.5 L282 0"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.32"
                      strokeWidth="1"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d="M0 0 L300 0"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.6"
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </div>
                <div className={FACE} style={PAPER.flapInside} />
              </motion.div>

              {/* Wax seal — the button */}
              <div
                className="absolute left-1/2 z-40 -translate-x-1/2 -translate-y-1/2"
                style={{ top: `${FLAP_TIP}%` }}
              >
                <motion.span
                  aria-hidden="true"
                  variants={v("halo")}
                  className="pointer-events-none absolute inset-0"
                >
                  {motionOn ? (
                    <motion.span
                      className="absolute -inset-2 rounded-full border border-inv-seal"
                      initial={{ scale: 0.92, opacity: 0 }}
                      animate={{ scale: [0.92, 1.5], opacity: [0.75, 0] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut", repeatDelay: 0.4 }}
                    />
                  ) : null}
                  <span className="absolute -inset-3 rounded-full bg-inv-seal/25 blur-md" />
                </motion.span>

                <motion.button
                  type="button"
                  onClick={open}
                  aria-label={copy.action}
                  aria-describedby={hintId}
                  aria-disabled={opening || undefined}
                  variants={v("seal")}
                  style={{ width: SEAL_SIZE, height: SEAL_SIZE }}
                  className={cn(
                    "relative grid place-items-center rounded-full outline-offset-4",
                    !opening && ["focus-visible:outline-2", text.ring].join(" "),
                  )}
                >
                  <motion.span variants={v("sealLeft")} className="absolute inset-0 [clip-path:inset(-25%_50%_-25%_-25%)]">
                    <WaxSeal size={SEAL_SIZE} shimmer>
                      <SealGlyph invitation={invitation} />
                    </WaxSeal>
                  </motion.span>
                  <motion.span variants={v("sealRight")} className="absolute inset-0 [clip-path:inset(-25%_-25%_-25%_50%)]">
                    <WaxSeal size={SEAL_SIZE} shimmer>
                      <SealGlyph invitation={invitation} />
                    </WaxSeal>
                  </motion.span>
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* Action caption */}
          <motion.p
            aria-hidden="true"
            variants={v("caption")}
            className={cn("-mt-2 flex items-center gap-3 font-serif text-base leading-[1.7]", text.eyebrow)}
          >
            <span className="h-px w-7 bg-current opacity-50" />
            {copy.action}
            <span className="h-px w-7 bg-current opacity-50" />
          </motion.p>
        </div>

        <motion.p variants={v("caption")} className={cn("mt-8 font-serif text-[15px] leading-[1.7]", text.quiet)}>
          {BRAND.name_bn}
        </motion.p>
      </div>
    </motion.section>
  );
}

export default EnvelopeIntro;
