"use client";

import { AnimatePresence, motion, type PanInfo, type Variants } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { SmartImage } from "@/components/ui";
import { toBnDigits } from "@/lib/bn";
import type { ImageAsset } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EASE_LUXE, usePrefersReducedMotion } from "./reveal";

export interface LightboxProps {
  images: ImageAsset[];
  /** Index of the open picture, or `null` when closed. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Used for alt text: "{altPrefix} — ছবি ৩". */
  altPrefix: string;
}

const FOCUSABLE = "button:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])";
const SWIPE_DISTANCE = 56;
const SWIPE_VELOCITY = 420;

export function imageAlt(altPrefix: string, image: ImageAsset, index: number): string {
  const caption = image.caption.trim();
  const base = `${altPrefix} — ছবি ${toBnDigits(index + 1)}`;
  return caption ? `${base}: ${caption}` : base;
}

/**
 * Fullscreen photo viewer built on a modal `<dialog>` (top layer, so it
 * escapes transformed ancestors while still inheriting the theme tokens).
 * Escape, arrow keys, swipe, prev/next buttons and backdrop taps all work;
 * body scrolling is locked and focus returns to the opener on close.
 */
export function Lightbox({ images, index, onIndexChange, onClose, altPrefix }: LightboxProps) {
  if (index === null || images.length === 0) return null;
  const safeIndex = Math.min(Math.max(index, 0), images.length - 1);
  return (
    <LightboxDialog
      images={images}
      index={safeIndex}
      onIndexChange={onIndexChange}
      onClose={onClose}
      altPrefix={altPrefix}
    />
  );
}

interface DialogProps extends Omit<LightboxProps, "index"> {
  index: number;
}

function LightboxDialog({ images, index, onIndexChange, onClose, altPrefix }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const draggedRef = useRef(false);
  const [direction, setDirection] = useState(1);
  const reduced = usePrefersReducedMotion();
  const titleId = useId();
  const count = images.length;
  const multiple = count > 1;
  const image = images[index];
  const caption = image.caption.trim();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
      root.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  const go = (delta: number) => {
    if (!multiple) return;
    setDirection(delta);
    onIndexChange((index + delta + count) % count);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
    } else if (event.key === "Tab") {
      // Keep focus cycling inside the viewer.
      const focusable = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const handleBackdrop = (event: MouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  // A drag ends with a click on the slide; it must not count as a backdrop tap.
  const handleSlideClick = (event: MouseEvent<HTMLElement>) => {
    if (draggedRef.current) {
      draggedRef.current = false;
      return;
    }
    handleBackdrop(event);
  };

  const handleDragEnd = (_event: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) go(1);
    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) go(-1);
  };

  const neighbours = multiple
    ? Array.from(new Set([(index + 1) % count, (index - 1 + count) % count])).filter(
        (n) => n !== index,
      )
    : [];

  const slideOffset = reduced ? 0 : 64;
  const slideVariants: Variants = {
    enter: (d: number) => ({ opacity: 0, x: d * slideOffset }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: -d * slideOffset }),
  };
  const chrome =
    "grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20 active:bg-white/25 focus-visible:outline-inv-accent-soft disabled:opacity-30";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden border-0 bg-[color-mix(in_oklab,var(--inv-envelope-deep)_22%,#060507)] p-0 text-white backdrop:bg-transparent"
    >
      <motion.div
        className="flex size-full flex-col"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduced ? 0 : 0.3, ease: EASE_LUXE }}
      >
        <div className="flex items-center justify-between gap-3 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
          <p id={titleId} className="ps-2 text-[15px] leading-[1.7] text-white/80">
            <span className="sr-only">{altPrefix} — ছবি </span>
            <span aria-live="polite" className="tabular-nums">
              {toBnDigits(index + 1)} / {toBnDigits(count)}
            </span>
          </p>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="বন্ধ করুন" className={chrome}>
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="relative min-h-0 flex-1" onClick={handleBackdrop}>
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={index}
              custom={direction}
              className="absolute inset-x-3 inset-y-2 touch-pan-y sm:inset-x-20"
              onClick={handleSlideClick}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reduced ? 0.15 : 0.45, ease: EASE_LUXE }}
              drag={multiple && !reduced ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.55}
              onDragStart={() => {
                draggedRef.current = true;
              }}
              onDragEnd={handleDragEnd}
            >
              <SmartImage
                src={image.url}
                alt={imageAlt(altPrefix, image, index)}
                fill
                sizes="100vw"
                loading="eager"
                draggable={false}
                className="pointer-events-none object-contain select-none"
                fallbackClassName="bg-transparent text-white/40"
              />
            </motion.div>
          </AnimatePresence>

          {multiple ? (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="আগের ছবি"
                className={cn(chrome, "absolute top-1/2 left-4 z-10 hidden -translate-y-1/2 sm:grid")}
              >
                <ChevronLeft aria-hidden="true" className="size-6" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="পরের ছবি"
                className={cn(chrome, "absolute top-1/2 right-4 z-10 hidden -translate-y-1/2 sm:grid")}
              >
                <ChevronRight aria-hidden="true" className="size-6" />
              </button>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-3 px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-center sm:px-5">
          {multiple ? (
            <button type="button" onClick={() => go(-1)} aria-label="আগের ছবি" className={cn(chrome, "sm:hidden")}>
              <ChevronLeft aria-hidden="true" className="size-6" />
            </button>
          ) : null}
          <p
            aria-live="polite"
            className="min-h-11 flex-1 text-center font-serif text-base leading-[1.75] text-pretty text-white/90 sm:max-w-2xl sm:flex-none"
          >
            {caption}
          </p>
          {multiple ? (
            <button type="button" onClick={() => go(1)} aria-label="পরের ছবি" className={cn(chrome, "sm:hidden")}>
              <ChevronRight aria-hidden="true" className="size-6" />
            </button>
          ) : null}
        </div>
      </motion.div>

      {neighbours.length > 0 ? (
        <div aria-hidden="true" className="pointer-events-none invisible absolute size-px overflow-hidden">
          {neighbours.map((n) => (
            <div key={n} className="relative size-px">
              <SmartImage src={images[n].url} alt="" fill sizes="100vw" loading="eager" fallback={null} />
            </div>
          ))}
        </div>
      ) : null}
    </dialog>
  );
}
