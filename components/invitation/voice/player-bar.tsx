"use client";

import { LoaderCircle, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useCallback, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import {
  useVoiceBlocked,
  useVoiceDuration,
  useVoiceMuted,
  useVoiceStatus,
  useVoiceTime,
} from "./context";
import type { VoiceEngine } from "./engine";
import { formatVoiceClock, formatVoiceSpoken } from "./format";

export interface VoicePlayerBarProps {
  engine: VoiceEngine;
  className?: string;
}

const RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-inv-accent";

const ICON_BUTTON = cn(
  "grid size-10 shrink-0 place-items-center rounded-full text-inv-primary transition-[background-color,transform] duration-300 ease-luxe hover:bg-inv-primary/10 active:scale-95",
  RING,
);

function isRunning(status: string): boolean {
  return status === "playing" || status === "loading";
}

function PlayButton({ engine }: { engine: VoiceEngine }) {
  const status = useVoiceStatus(engine);
  const blocked = useVoiceBlocked(engine);
  const running = isRunning(status);
  const label = running ? "ভয়েস থামান" : "ভয়েস চালান";

  return (
    <button
      type="button"
      onClick={engine.toggle}
      aria-label={label}
      title={label}
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-full bg-inv-primary text-inv-on-primary shadow-[0_6px_16px_-8px_rgb(0_0_0/0.45)] transition-transform duration-300 ease-luxe hover:scale-[1.04] active:scale-95",
        RING,
        blocked && !running && "animate-voice-pulse",
      )}
    >
      {status === "loading" ? (
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin" strokeWidth={2} />
      ) : running ? (
        <Pause aria-hidden="true" className="size-[18px]" fill="currentColor" strokeWidth={0} />
      ) : (
        <Play aria-hidden="true" className="size-[18px] translate-x-px" fill="currentColor" strokeWidth={0} />
      )}
    </button>
  );
}

function ProgressSlider({ engine }: { engine: VoiceEngine }) {
  const time = useVoiceTime(engine);
  const duration = useVoiceDuration(engine);
  const known = duration > 0;
  const value = known ? Math.min(time, duration) : 0;
  const percent = known ? (value / duration) * 100 : 0;

  return (
    <input
      type="range"
      min={0}
      max={known ? duration : 1}
      step={0.1}
      value={value}
      disabled={!known}
      onChange={(event) => engine.seek(Number(event.currentTarget.value))}
      aria-label="চিঠির ভয়েসওভারে এগিয়ে বা পিছিয়ে যান"
      aria-valuetext={`${formatVoiceSpoken(value)}, মোট ${formatVoiceSpoken(duration)}`}
      style={{ "--voice-progress": `${percent}%` } as CSSProperties}
      className={cn("voice-range block h-7 w-full rounded-full", RING)}
    />
  );
}

function TimeLabel({ engine }: { engine: VoiceEngine }) {
  const time = useVoiceTime(engine);
  const duration = useVoiceDuration(engine);
  return (
    <p aria-hidden="true" className="flex items-baseline gap-1 text-[13px] leading-none text-inv-muted tabular-nums">
      {/* Fixed-width slots: Bengali digits are not equally wide in every font. */}
      <span className="inline-block min-w-[2.4em] text-end text-inv-ink">{formatVoiceClock(time)}</span>
      <span className="opacity-60">/</span>
      <span className="inline-block min-w-[2.4em]">{formatVoiceClock(duration)}</span>
    </p>
  );
}

function MuteButton({ engine }: { engine: VoiceEngine }) {
  const muted = useVoiceMuted(engine);
  return (
    <button
      type="button"
      onClick={() => engine.setMuted(!muted)}
      aria-pressed={!muted}
      aria-label="ভয়েসের শব্দ"
      title={muted ? "ভয়েস চালু করুন" : "ভয়েস বন্ধ রেখে পড়ে যান"}
      className={ICON_BUTTON}
    >
      {muted ? (
        <VolumeX aria-hidden="true" className="size-[18px] opacity-80" strokeWidth={1.75} />
      ) : (
        <Volume2 aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
      )}
    </button>
  );
}

function StatusLine({ engine }: { engine: VoiceEngine }) {
  const status = useVoiceStatus(engine);
  const blocked = useVoiceBlocked(engine);
  let message = "";
  if (status === "error") message = "ভয়েসটি এখন চালানো যাচ্ছে না — আবার চেষ্টা করতে ▶ চাপুন";
  else if (blocked && !isRunning(status)) message = "ভয়েস শুনতে ▶ চাপুন";

  return (
    <p
      role="status"
      className="px-1 pt-0.5 pb-1 text-center font-serif text-[13px] leading-[1.6] text-inv-muted empty:hidden"
    >
      {message}
    </p>
  );
}

/**
 * The narration's controls, pinned to the top of the letter while it is
 * read: play / pause, replay, a scrubbable timeline with Bengali time, and
 * a read-along mute (the marker keeps moving while the voice is silent).
 * Quiet stationery styling — a hairline border on translucent paper.
 */
export function VoicePlayerBar({ engine, className }: VoicePlayerBarProps) {
  const { follow } = engine;
  // The follow controller measures the bar to keep the spoken line clear of it.
  const attach = useCallback((node: HTMLDivElement | null) => follow.attachBar(node), [follow]);

  return (
    <div
      ref={attach}
      data-voice-bar=""
      role="group"
      aria-label="চিঠির ভয়েসওভার"
      className={cn(
        "sticky top-[max(0.75rem,env(safe-area-inset-top))] z-20 -mx-2 rounded-2xl border border-inv-line bg-inv-surface/80 px-2 py-1.5 shadow-[0_12px_28px_-20px_rgb(0_0_0/0.55)] backdrop-blur-md sm:-mx-4 sm:px-3",
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        <PlayButton engine={engine} />
        <div className="min-w-0 flex-1">
          <ProgressSlider engine={engine} />
          <div className="-mt-1 flex items-center justify-between gap-1">
            <TimeLabel engine={engine} />
            <div className="-me-1.5 flex items-center">
              <button
                type="button"
                onClick={engine.replay}
                aria-label="শুরু থেকে শুনুন"
                title="শুরু থেকে শুনুন"
                className={ICON_BUTTON}
              >
                <RotateCcw aria-hidden="true" className="size-[17px]" strokeWidth={1.75} />
              </button>
              <MuteButton engine={engine} />
            </div>
          </div>
        </div>
      </div>
      <StatusLine engine={engine} />
    </div>
  );
}
