"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Switch } from "@/components/ui";
import type { GuestWish, PublicBrand, PublicInvitation } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  isPreviewReadyMessage,
  PHONE_SIZE,
  PREVIEW_PATH,
  STUDIO_SOURCE,
  type StudioDraftMessage,
} from "./preview-protocol";

/** Bezel around the 390×780 screen, in logical px. */
const BEZEL = 11;
const FRAME = {
  width: PHONE_SIZE.width + BEZEL * 2,
  height: PHONE_SIZE.height + BEZEL * 2,
};
const POST_DELAY_MS = 200;

export interface LivePreviewProps {
  invitation: PublicInvitation;
  wishes: GuestWish[];
  brand: PublicBrand;
  /**
   * `contain` fits the phone inside the box (desktop sidebar);
   * `width` scales it to the available width only (phones).
   */
  fit: "contain" | "width";
  className?: string;
}

/**
 * A phone frame around a same-origin iframe of `/admin/preview`, so the
 * invitation renders at a real 390px mobile viewport and its responsive
 * styles are exact. The draft is posted to the iframe (debounced) and on
 * every "ready" handshake; the frame is scaled with a CSS transform to fit.
 */
export function LivePreview({ invitation, wishes, brand, fit, className }: LivePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const [replay, setReplay] = useState(0);
  const [envelopeOpen, setEnvelopeOpen] = useState(true);

  const message = useMemo<StudioDraftMessage>(
    () => ({
      source: STUDIO_SOURCE,
      type: "draft",
      invitation,
      wishes,
      brand,
      skipEnvelope: envelopeOpen,
      replay,
    }),
    [invitation, wishes, brand, envelopeOpen, replay],
  );

  const latestRef = useRef(message);
  useEffect(() => {
    latestRef.current = message;
  }, [message]);

  // Debounced push of every change.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      iframeRef.current?.contentWindow?.postMessage(message, window.location.origin);
    }, POST_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [message]);

  // The preview announces itself on load (and after any reload): answer at once.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const frame = iframeRef.current?.contentWindow;
      if (!frame || event.source !== frame) return;
      if (isPreviewReadyMessage(event.data)) {
        frame.postMessage(latestRef.current, window.location.origin);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const node = boxRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox({ width, height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  let scale = 0;
  if (box && box.width > 0) {
    scale =
      fit === "contain" && box.height > 0
        ? Math.min(1, box.width / FRAME.width, box.height / FRAME.height)
        : Math.min(1, box.width / FRAME.width);
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<RotateCcw />}
          onClick={() => {
            setEnvelopeOpen(false);
            setReplay((value) => value + 1);
          }}
          className="-ms-2"
        >
          Replay envelope
        </Button>
        <Switch
          checked={envelopeOpen}
          onCheckedChange={setEnvelopeOpen}
          label={<span className="text-[15px]">Start opened</span>}
          labelPosition="end"
          className="gap-2.5"
        />
      </div>

      <div
        ref={boxRef}
        className={cn("relative min-h-0 w-full", fit === "contain" ? "flex-1" : undefined)}
        style={fit === "width" ? { height: FRAME.height * scale } : undefined}
      >
        <div
          className="absolute top-0 left-1/2"
          style={{
            width: FRAME.width,
            height: FRAME.height,
            transform: `translateX(-50%) scale(${scale})`,
            transformOrigin: "top center",
            visibility: scale > 0 ? "visible" : "hidden",
          }}
        >
          <div
            className="relative size-full rounded-[3.25rem] bg-ink-900 shadow-luxe ring-1 ring-gold-500/40"
            style={{ padding: BEZEL }}
          >
            <span
              aria-hidden="true"
              className="absolute top-28 -left-[3px] h-14 w-[3px] rounded-s bg-ink-700"
            />
            <span
              aria-hidden="true"
              className="absolute top-28 -right-[3px] h-20 w-[3px] rounded-e bg-ink-700"
            />
            <div className="relative size-full overflow-hidden rounded-[2.6rem] bg-ivory-100">
              <iframe
                ref={iframeRef}
                title="Live preview"
                src={PREVIEW_PATH}
                width={PHONE_SIZE.width}
                height={PHONE_SIZE.height}
                className="block size-full border-0"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
