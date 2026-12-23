"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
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
/** A follow-scroll counts as ours until "scrollend", or this long at most. */
const PROGRAMMATIC_MS = 1200;
/** Outside a follow-scroll, the page moving this far from where it last rested is a manual scroll. */
const MANUAL_SCROLL_PX = 80;
/** Without "scrollend", the page is at rest after this long without a scroll event. */
const SETTLE_MS = 200;
/**
 * After the viewport changes size (rotation, a window resize, the mobile URL
 * bar), the page reflows and the browser moves it by itself to keep the text
 * in place (scroll anchoring); for this long, moves only rebase the rest position.
 */
const REFLOW_MS = 700;

/** Comfort band (fractions of the viewport height) and where a follow-scroll places the phrase. */
const BAND_TOP = 0.08;
const BAND_BOTTOM = 0.7;
const ANCHOR = 0.38;

/** Focus targets whose keys must not count as page scrolling. */
function isInteractive(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest("input, textarea, select, button, a[href], [contenteditable], [role='button'], [data-voice-bar]") !== null;
}

/**
 * A drag that starts here is operating a control, not scrolling: the
 * scrubber, a real button or a link. A drag on the player bar's background
 * scrolls the page like anywhere else.
 */
function isDragControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest("input[type='range'], button, a[href]") !== null;
}

/** A middle-click here opens a link in a new tab instead of starting autoscroll. */
function isLink(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest("a[href], area[href]") !== null;
}

/**
 * Tells the page's own follow-scrolls from everything else that moves it
 * (scrollbar drags, overlay scrollbars, find-in-page jumps, middle-click
 * autoscroll), using only "scroll" / "scrollend". A follow-scroll opens a
 * programmatic window that lasts until "scrollend" or `PROGRAMMATIC_MS`.
 * Outside it, a move of more than `MANUAL_SCROLL_PX` from the last resting
 * position is manual; smaller drifts (scroll anchoring, late layout) are not,
 * and neither is anything in the `REFLOW_MS` after the viewport changes size.
 */
class ScrollGuard {
  private programmatic = false;
  private windowTimer: ReturnType<typeof setTimeout> | null = null;
  private settleTimer: ReturnType<typeof setTimeout> | null = null;
  /** Where the last follow-scroll was headed; positions between it and `rest` are its tail. */
  private target: number | null = null;
  private rest = 0;
  /** `performance.now()` until which the page is reflowing after a resize. */
  private reflowUntil = 0;

  /** Start watching from the current position. */
  start(): void {
    this.rest = window.scrollY;
  }

  stop(): void {
    if (this.windowTimer !== null) clearTimeout(this.windowTimer);
    if (this.settleTimer !== null) clearTimeout(this.settleTimer);
    this.windowTimer = null;
    this.settleTimer = null;
    this.programmatic = false;
    this.target = null;
    this.reflowUntil = 0;
  }

  /** The viewport changed size: the page reflows and may be moved by the browser itself. */
  onResize(): void {
    this.reflowUntil = performance.now() + REFLOW_MS;
    this.rest = window.scrollY;
    this.target = null;
  }

  /** `followPhrase` is about to scroll the window to `top`. */
  mark(top: number): void {
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const target = Math.min(Math.max(0, top), max);
    if (Math.abs(target - window.scrollY) < 1 && !this.programmatic) return; // No movement, no events.
    this.target = target;
    this.programmatic = true;
    if (this.windowTimer !== null) clearTimeout(this.windowTimer);
    this.windowTimer = setTimeout(() => this.endProgrammatic(false), PROGRAMMATIC_MS);
  }

  /** `finished`: "scrollend" — the follow-scroll is over; else it may still be gliding. */
  private endProgrammatic(finished: boolean): void {
    if (this.windowTimer !== null) clearTimeout(this.windowTimer);
    this.windowTimer = null;
    this.programmatic = false;
    this.rest = window.scrollY;
    if (finished) this.target = null;
  }

  private settle(): void {
    if (this.settleTimer !== null) clearTimeout(this.settleTimer);
    this.settleTimer = null;
    this.rest = window.scrollY;
    this.target = null;
  }

  /** A "scroll" event: `true` when it is a manual scroll. */
  onScroll(): boolean {
    if (this.programmatic) return false;
    if (performance.now() < this.reflowUntil) {
      // Scroll anchoring keeping the text in place, not the reader.
      this.rest = window.scrollY;
      return false;
    }
    if (this.settleTimer !== null) clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => this.settle(), SETTLE_MS);
    const y = window.scrollY;
    let low = this.rest;
    let high = this.rest;
    if (this.target !== null) {
      // A follow-scroll still gliding past its window toward its target.
      low = Math.min(low, this.target);
      high = Math.max(high, this.target);
    }
    return y < low - MANUAL_SCROLL_PX || y > high + MANUAL_SCROLL_PX;
  }

  /** A "scrollend" event. */
  onScrollEnd(): void {
    if (this.programmatic) this.endProgrammatic(true);
    else this.settle();
  }
}

/** Scroll so the phrase sits at ~38% of the viewport, unless it is already comfortably in view. */
function followPhrase(
  engine: VoiceEngine,
  guard: ScrollGuard,
  active: number,
  reducedMotion: boolean,
  force: boolean,
): void {
  const node = engine.follow.findSegment(active);
  if (!node) return;
  const height = window.innerHeight;
  const rect = node.getBoundingClientRect();
  const top = engine.follow.barBottom() + height * BAND_TOP;
  if (!force && rect.top >= top && rect.bottom <= height * BAND_BOTTOM) return;
  const anchor = Math.max(height * ANCHOR, top);
  const targetY = Math.max(0, window.scrollY + rect.top - anchor);
  guard.mark(targetY);
  window.scrollTo({ top: targetY, behavior: reducedMotion ? "auto" : "smooth" });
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
 * comfortable reading band. Manual scrolling pauses that, detected in
 * layers: the wheel, a touch drag, a scrolling key, Ctrl/Cmd+F, a press in
 * the scrollbar gutter or with the middle button — and, for anything else
 * (overlay scrollbars, find-in-page jumps), a page move that is not one of
 * our own follow-scrolls (`ScrollGuard`). While follow is paused, or the
 * phrase has drifted off-screen, a small pill at the bottom offers the way
 * back.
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
  const [guard] = useState(() => new ScrollGuard());

  const playing = status === "playing" || status === "loading";
  const live = enabled && playing && active >= 0 && !held;
  const shown = live && !typing && (!following || lost);

  // Manual input pauses follow.
  useEffect(() => {
    if (!engine || !enabled) return;
    const follow = engine.follow;
    let touch: { x: number; y: number } | null = null;

    const onWheel = () => follow.release();
    const onPointerDown = (event: PointerEvent) => {
      // Middle-click autoscroll (on a link it opens a tab instead), or a press
      // on the classic scrollbar (thumb drag, track, arrows).
      if (event.button === 1) {
        if (!isLink(event.target)) follow.release();
        return;
      }
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const root = document.documentElement;
      if (event.clientX >= root.clientWidth || event.clientY >= root.clientHeight) follow.release();
    };
    const onTouchStart = (event: TouchEvent) => {
      const point = event.touches[0];
      touch = point && !isDragControl(event.target) ? { x: point.clientX, y: point.clientY } : null;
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
      // Find in page jumps to its matches: the page is the reader's now.
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "f") {
        follow.release();
        return;
      }
      if (event.key === "F3") {
        follow.release();
        return;
      }
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (!SCROLL_KEYS.has(event.key) || isInteractive(event.target)) return;
      follow.release();
    };
    const onScroll = () => {
      if (guard.onScroll()) follow.release();
    };
    const onScrollEnd = () => guard.onScrollEnd();
    const onResize = () => guard.onResize();
    const viewport = window.visualViewport;

    guard.start();
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });
    viewport?.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", onScrollEnd, { passive: true });
    return () => {
      guard.stop();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      viewport?.removeEventListener("resize", onResize);
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [engine, enabled, guard]);

  // Follow: a new phrase (or follow re-engaging, or the opening dwell ending) brings it into the band.
  useEffect(() => {
    if (!engine || !live || !following) return;
    followPhrase(engine, guard, active, reducedMotion, false);
  }, [engine, guard, live, following, active, reducedMotion]);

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
    followPhrase(engine, guard, engine.getActive(), reducedMotion, true);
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
