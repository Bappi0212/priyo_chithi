"use client";

import { useEffect, useState } from "react";
import { WaxSeal } from "@/components/brand";
import { InvitationExperience } from "@/components/invitation/InvitationExperience";
import { DEFAULT_SETTINGS } from "@/lib/constants";
import { normalizeInvitation, normalizeWish, toPublicInvitation } from "@/lib/invitation";
import type { GuestWish, PublicBrand, PublicInvitation } from "@/lib/types";
import {
  isStudioDraftEnvelope,
  PREVIEW_SOURCE,
  type PreviewReadyMessage,
} from "./preview-protocol";

interface PreviewState {
  invitation: PublicInvitation;
  wishes: GuestWish[];
  brand: PublicBrand;
  skipEnvelope: boolean;
  replay: number;
}

function str(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function readBrand(value: unknown): PublicBrand {
  const raw = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  return {
    whatsapp_number: str(raw.whatsapp_number, DEFAULT_SETTINGS.whatsapp_number),
    facebook_url: str(raw.facebook_url, DEFAULT_SETTINGS.facebook_url),
    domain: str(raw.domain, DEFAULT_SETTINGS.domain),
  };
}

/** Turn an untrusted message into renderable state, or `null` when it is unusable. */
function readMessage(data: Record<string, unknown>): PreviewState | null {
  const invitation = normalizeInvitation(data.invitation);
  if (!invitation) return null;
  const wishes = (Array.isArray(data.wishes) ? data.wishes : [])
    .map(normalizeWish)
    .filter((wish): wish is GuestWish => wish !== null)
    .slice(0, 24);
  const replay = typeof data.replay === "number" && Number.isFinite(data.replay) ? data.replay : 0;
  return {
    invitation: toPublicInvitation(invitation),
    wishes,
    brand: readBrand(data.brand),
    skipEnvelope: data.skipEnvelope === true,
    replay,
  };
}

/**
 * The page inside the studio's phone frame. It renders the real invitation
 * experience in `preview` mode from drafts posted by the parent window and
 * keeps it mounted between drafts, so typing never flickers. It remounts
 * only when the type changes, the envelope setting changes or the studio
 * asks for a replay.
 */
export function PreviewReceiver() {
  const [state, setState] = useState<PreviewState | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== window.parent) return;
      if (!isStudioDraftEnvelope(event.data)) return;
      const next = readMessage(event.data);
      if (next) setState(next);
    };
    window.addEventListener("message", onMessage);

    if (window.parent !== window) {
      const ready: PreviewReadyMessage = { source: PREVIEW_SOURCE, type: "ready" };
      window.parent.postMessage(ready, window.location.origin);
    }
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!state) return <WaitingForStudio />;

  const key = `${state.invitation.type}:${state.replay}:${state.skipEnvelope ? "open" : "closed"}`;
  return (
    <InvitationExperience
      key={key}
      invitation={state.invitation}
      wishes={state.wishes}
      brand={state.brand}
      mode="preview"
      skipEnvelope={state.skipEnvelope}
    />
  );
}

function WaitingForStudio() {
  return (
    <div
      role="status"
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-ivory-100 px-8 text-center"
    >
      <div aria-hidden="true" className="bg-paper pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(46% 30% at 50% 44%, rgb(226 194 117 / 0.28), transparent 72%)",
        }}
      />
      <div className="relative animate-float">
        <WaxSeal size={84} tone="brand" shimmer>
          প
        </WaxSeal>
      </div>
      <p className="relative mt-7 font-serif text-xl leading-[1.6] font-semibold text-maroon-900">
        চিঠিটি সাজানো হচ্ছে…
      </p>
      <p lang="en" className="relative mt-1.5 max-w-60 text-[15px] leading-[1.7] text-ink-600">
        The live preview appears here as soon as the studio connects.
      </p>
    </div>
  );
}
