"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect } from "react";
import { useTextEntryFocused } from "@/components/invitation/FloatingControls";
import { cn } from "@/lib/utils";
import {
  useVoice,
  useVoiceActive,
  useVoiceFollowDirection,
  useVoiceFollowHeld,
  useVoiceFollowing,
  useVoiceFollowLost,
  useVoiceStatus,
} from "./context";
import type { VoiceEngine } from "./engine";

export interface VoiceFollowProps {
  /** The envelope has fully opened: nothing scrolls before that. */
  enabled: boolean;
  reducedMotion: boolean;
  /**
   * Room kept free for the floating controls column at the right: `narrow`
   * for the usual 48px buttons at the bottom, `wide` when the voice pill
   * itself sits at the bottom of the column.
   */
  clearance?: "narrow" | "wide";
}

/** Keys that scroll the page; pressing one (outside a form field) pauses follow. */
const SCROLL_KEYS = new Set(["PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown", " ", "Spacebar"]);
/** A finger must travel this far before it counts as a manual scroll. */
const TOUCH_SLOP_PX = 8;
/** How often the active phrase's position is checked while the voice plays. */
const MEASURE_MS = 300;

/** Comfort band (fractions of the viewport height) and where a follow-scroll places the phrase. */
const BAND_TOP = 0.08;
const BAND_BOTTOM = 0.7;
const ANCHOR = 0.38;

function isInteractive(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest("input, textarea, select, button, a[href], [contenteditable], [role='button'], [data-voice-bar]") !== null;
}

/** Scroll so the phrase sits at ~38% of the viewport, unless it is already comfortably in view. */
function followPhrase(engine: VoiceEngine, active: number, reducedMotion: boolean, force: boolean): void {
  const node = engine.follow.findSegment(active);
  if (!node) return;
  const height = window.innerHeight;
  const rect = node.getBoundingClientRect();
  const top = engine.follow.barBottom() + height * BAND_TOP;
  if (!force && rect.top >= top && rect.bottom <= height * BAND_BOTTOM) return;
  const anchor = Math.max(height * ANCHOR, top);
  window.scrollTo({
    top: Math.max(0, window.scrollY + rect.top - anchor),
    behavior: reducedMotion ? "auto" : "smooth",
  });
}

function measurePhrase(engine: VoiceEngine, active: number): void {
  const node = engine.follow.findSegment(active);
  if (!node) return;
  const height = window.innerHeight;
  const rect = node.getBoundingClientRect();
  const onScreen = rect.bottom > engine.follow.barBottom() && rect.top < height;
  engine.follow.setOnScreen(onScreen, rect.top + rect.height / 2 < height * ANCHOR ? "up" : "down");
}

/**
 * Gentle auto-scroll for the read-along letter, and the "চলমান লাইনে ফিরুন"
 * pill. While the voice plays, the phrase being spoken is kept inside a
 * comfortable reading band. Manual input — the wheel, a touch drag, or a
 * scrolling key — pauses that (scroll events are never used: programmatic
 * scrolls fire them too). While follow is paused, or the phrase has drifted
 * off-screen, a small pill at the bottom offers the way back.
 */
export function VoiceFollow({ enabled, reducedMotion, clearance = "narrow" }: VoiceFollowProps) {
  const engine = useVoice()?.engine ?? null;
  const status = useVoiceStatus(engine);
  const active = useVoiceActive(engine);
  const following = useVoiceFollowing(engine);
  const held = useVoiceFollowHeld(engine);
  const lost = useVoiceFollowLost(engine);
  const direction = useVoiceFollowDirection(engine);
  const typing = useTextEntryFocused();

  const playing = status === "playing" || status === "loading";
  const live = enabled && playing && active >= 0 && !held;
  const shown = live && !typing && (!following || lost);

  // Manual input pauses follow.
  useEffect(() => {
    if (!engine || !enabled) return;
    const follow = engine.follow;
    let touch: { x: number; y: number } | null = null;

    const onWheel = () => follow.release();
    const onTouchStart = (event: TouchEvent) => {
      const point = event.touches[0];
      touch = point && !isInteractive(event.target) ? { x: point.clientX, y: point.clientY } : null;
    };
    const onTouchMove = (event: TouchEvent) => {
      const point = event.touches[0];
      if (!touch || !point) return;
      if (Math.hypot(point.clientX - touch.x, point.clientY - touch.y) > TOUCH_SLOP_PX) {
        touch = null;
        follow.release();
      }
    };
    const onTouchEnd = () => {
      touch = null;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (!SCROLL_KEYS.has(event.key) || isInteractive(event.target)) return;
      follow.release();
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [engine, enabled]);

  // Follow: a new phrase (or follow re-engaging, or the opening dwell ending) brings it into the band.
  useEffect(() => {
    if (!engine || !live || !following) return;
    followPhrase(engine, active, reducedMotion, false);
  }, [engine, live, following, active, reducedMotion]);

  // Keep track of whether the phrase is on screen, and in which direction it lies.
  useEffect(() => {
    if (!engine || !live) return;
    measurePhrase(engine, active);
    const timer = setInterval(() => measurePhrase(engine, active), MEASURE_MS);
    return () => clearInterval(timer);
  }, [engine, live, active]);

  if (!engine) return null;

  const handleClick = () => {
    engine.follow.engage();
    followPhrase(engine, engine.getActive(), reducedMotion, true);
  };

  const Arrow = direction === "up" ? ArrowUp : ArrowDown;

  return (
    <div
      className={cn(
        "bottom-safe pointer-events-none fixed inset-x-0 z-40 flex justify-center ps-[max(0.75rem,env(safe-area-inset-left))]",
        clearance === "wide"
          ? "pe-[calc(max(0.75rem,env(safe-area-inset-right))+9.75rem)]"
          : "pe-[calc(max(0.75rem,env(safe-area-inset-right))+3.75rem)]",
      )}
    >
      <button
        type="button"
        onClick={handleClick}
        inert={!shown}
        aria-hidden={!shown || undefined}
        className={cn(
          "inline-flex h-11 items-center gap-1.5 rounded-full border border-inv-line bg-inv-surface/90 ps-3.5 pe-4 font-serif text-[14px] font-semibold whitespace-nowrap text-inv-primary shadow-card backdrop-blur-md transition-[opacity,transform] duration-300 ease-luxe active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inv-accent",
          shown ? "pointer-events-auto translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        )}
      >
        <Arrow aria-hidden="true" className="size-4" strokeWidth={2} />
        চলমান লাইনে ফিরুন
      </button>
    </div>
  );
}
