"use client";

import { motion } from "framer-motion";
import { Music2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

export interface FloatingControlsProps {
  /** Shown once the envelope has been opened. */
  visible: boolean;
  /** Theme luminance — picks a WhatsApp green with enough contrast. */
  tone: "light" | "dark";
  /** Music toggle; omit when there is no music to offer. */
  music?: { playing: boolean; onToggle: () => void } | null;
  /**
   * Voiceover toggle, shown first as a labelled pill. `on` = narrating
   * audibly; `speaking` animates the sound-wave bars; omit without a voice.
   */
  voice?: { on: boolean; speaking: boolean; loading: boolean; onToggle: () => void } | null;
  /** Ready-made `wa.me` share link; omit to hide the share button. */
  shareHref?: string | null;
  reducedMotion?: boolean;
}

const NON_TEXT_INPUTS = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

/** `true` while the on-screen keyboard is likely open (a text field has focus). */
function isTextEntryFocused(): boolean {
  const element = document.activeElement;
  if (!element) return false;
  if (element instanceof HTMLTextAreaElement) return true;
  if (element instanceof HTMLInputElement) return !NON_TEXT_INPUTS.has(element.type);
  return element instanceof HTMLElement && element.isContentEditable;
}

function subscribeFocus(onChange: () => void): () => void {
  document.addEventListener("focusin", onChange);
  document.addEventListener("focusout", onChange);
  return () => {
    document.removeEventListener("focusin", onChange);
    document.removeEventListener("focusout", onChange);
  };
}

/** `true` while a text field has focus (the on-screen keyboard is likely open). */
export function useTextEntryFocused(): boolean {
  return useSyncExternalStore(subscribeFocus, isTextEntryFocused, () => false);
}

const BARS = [
  { duration: 1.05, peak: [0.35, 1, 0.55, 0.9, 0.35] },
  { duration: 0.85, peak: [0.7, 0.4, 1, 0.5, 0.7] },
  { duration: 1.2, peak: [0.5, 0.85, 0.3, 1, 0.5] },
  { duration: 0.95, peak: [0.9, 0.5, 0.75, 0.35, 0.9] },
] as const;

function Equaliser({ animate }: { animate: boolean }) {
  return (
    <span aria-hidden="true" className="flex h-4 items-end gap-[3px]">
      {BARS.map((bar, index) => (
        <motion.span
          key={index}
          className="h-full w-[3px] origin-bottom rounded-full bg-current"
          // Not `initial={false}`: that skips the mount animation, and the bars
          // mount already animating (the icon swaps in), so they would freeze.
          initial={{ scaleY: 0.55 }}
          animate={animate ? { scaleY: [...bar.peak] } : { scaleY: 0.55 }}
          transition={
            animate
              ? { duration: bar.duration, repeat: Infinity, ease: "easeInOut" }
              : { duration: 0.3 }
          }
        />
      ))}
    </span>
  );
}

const BUTTON =
  "grid size-12 place-items-center rounded-full border border-inv-line bg-inv-surface/85 shadow-card backdrop-blur-md transition-[transform,background-color] duration-300 ease-luxe hover:bg-inv-surface active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inv-accent";

const PILL =
  "inline-flex h-11 items-center gap-2 rounded-full border ps-3.5 pe-4 shadow-card backdrop-blur-md transition-[transform,background-color,color,border-color] duration-300 ease-luxe active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inv-accent";

/**
 * Compact floating controls for an opened invitation: the voiceover pill
 * (when the letter is narrated), a music toggle and a WhatsApp share button. Fixed bottom-right inside the safe area, slightly
 * translucent, and tucked away while a text field is focused so they never
 * sit on top of a form on a small phone.
 */
export function FloatingControls({
  visible,
  tone,
  voice,
  music,
  shareHref,
  reducedMotion = false,
}: FloatingControlsProps) {
  const typing = useTextEntryFocused();
  const shown = visible && !typing && Boolean(voice || music || shareHref);

  return (
    <div
      inert={!shown}
      className={cn(
        "bottom-safe fixed right-[max(0.75rem,env(safe-area-inset-right))] z-50 flex flex-col gap-2.5 transition-[opacity,transform] duration-500 ease-luxe",
        // With the wider voice pill on top, the round buttons line up under its right edge.
        voice ? "items-end" : "items-center",
        shown ? "translate-y-0 opacity-100 delay-500" : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      {voice && (
        <button
          type="button"
          onClick={voice.onToggle}
          aria-pressed={voice.on}
          aria-label="ভয়েসওভার"
          title={voice.on ? "ভয়েস বন্ধ করুন" : "ভয়েস চালু করুন"}
          className={cn(
            PILL,
            voice.on
              ? "border-transparent bg-inv-primary text-inv-on-primary hover:bg-inv-primary-deep"
              : "border-inv-line bg-inv-surface/85 text-inv-primary hover:bg-inv-surface",
          )}
        >
          {voice.on ? (
            <Equaliser animate={voice.speaking && !voice.loading && !reducedMotion} />
          ) : (
            <VolumeX aria-hidden="true" className="size-[18px]" strokeWidth={1.85} />
          )}
          <span className="font-serif text-[14px] leading-none font-semibold whitespace-nowrap">
            {voice.on ? "ভয়েস চালু" : "ভয়েস বন্ধ"}
          </span>
        </button>
      )}
      {music && (
        <button
          type="button"
          onClick={music.onToggle}
          aria-pressed={music.playing}
          // A toggle keeps one name; aria-pressed carries the on/off state.
          aria-label="আবহ সংগীত"
          title={music.playing ? "সংগীত বন্ধ করুন" : "সংগীত চালু করুন"}
          className={cn(BUTTON, "text-inv-primary")}
        >
          {music.playing ? (
            <Equaliser animate={!reducedMotion} />
          ) : (
            <Music2 aria-hidden="true" className="size-5 opacity-80" strokeWidth={1.75} />
          )}
        </button>
      )}
      {shareHref && (
        <a
          href={shareHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp-এ শেয়ার করুন"
          title="WhatsApp-এ শেয়ার করুন"
          className={cn(BUTTON, tone === "dark" ? "text-whatsapp" : "text-whatsapp-deep")}
        >
          <WhatsAppIcon size={22} />
        </a>
      )}
    </div>
  );
}

export default FloatingControls;
