"use client";

import {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { PublicInvitation } from "@/lib/types";
import { safeHttpUrl } from "@/lib/utils";
import { buildVoiceAlignment, judgeVoiceFit, type VoiceAlignment } from "@/lib/voice";
import { VoiceEngine, type VoiceStatus } from "./engine";
import type { FollowDirection } from "./follow";

export interface VoiceContextValue {
  engine: VoiceEngine;
  /** Timed phrases of the letter, or `null` without (readable) subtitles: the voice then plays without highlighting. */
  alignment: VoiceAlignment | null;
  /** The page has a playable voiceover. */
  available: boolean;
  /** Admin studio preview: never autoplays, manual play still works. */
  preview: boolean;
}

const VoiceContext = createContext<VoiceContextValue | null>(null);

/** Shares the page's voiceover with the letter, the player bar and the floating controls. Adds no DOM. */
export function VoiceProvider({ value, children }: { value: VoiceContextValue; children: ReactNode }) {
  return <VoiceContext value={value}>{children}</VoiceContext>;
}

/** The page's voiceover, or `null` outside a `VoiceProvider`. */
export function useVoice(): VoiceContextValue | null {
  return use(VoiceContext);
}

/** Media Session title: the salutation without its trailing comma. */
function sessionTitle(salutation: string): string {
  return salutation.trim().replace(/[\s,،;:—–-]+$/u, "");
}

/** Timed phrases, or `null` when the subtitles are judged to be another text (no phrase is lit then). */
function computeAlignment(title: string, body: string, srt: string): VoiceAlignment | null {
  if (!srt || !srt.trim()) return null;
  try {
    const alignment = buildVoiceAlignment(title, body, srt);
    if (!alignment || alignment.segments.length === 0) return null;
    return judgeVoiceFit(alignment.stats).highlight ? alignment : null;
  } catch (error) {
    console.warn("[voice] The subtitles could not be aligned with the letter.", error);
    return null;
  }
}

/**
 * Creates the page's voice engine and keeps it pointed at the invitation's
 * recording. Voice is available for `birthday_wish` pages with
 * `voice_enabled` and a safe URL. The engine is released on unmount (and
 * while a client navigation hides the route); it pauses while the tab is
 * hidden and resumes on return if it was playing.
 */
export function useVoiceSetup(invitation: PublicInvitation, preview: boolean): VoiceContextValue {
  const [engine] = useState(() => new VoiceEngine());
  const { wish, cover } = invitation.content;
  const url =
    invitation.type === "birthday_wish" && wish.voice_enabled ? safeHttpUrl(wish.voice_url) : null;
  const available = url !== null;
  const { letter_title: title, letter_body: body, voice_srt: srt } = wish;

  // Deterministic: the server and the client produce the same phrases.
  const alignment = useMemo(
    () => (available ? computeAlignment(title, body, srt) : null),
    [available, title, body, srt],
  );

  const artist = wish.sender_name.trim();
  const mediaTitle = sessionTitle(title);
  const artwork = safeHttpUrl(cover?.url);

  useEffect(() => {
    engine.configure({
      url,
      segments: alignment?.segments ?? [],
      fallbackDuration: alignment?.duration ?? 0,
      title: mediaTitle,
      artist,
      artwork,
    });
  }, [engine, url, alignment, mediaTitle, artist, artwork]);

  useEffect(() => {
    const onVisibility = () => engine.setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      engine.dispose();
    };
  }, [engine]);

  return useMemo(
    () => ({ engine, alignment, available, preview }),
    [engine, alignment, available, preview],
  );
}

/* ------------------------------------------------------------------ *
 * Snapshot hooks. Pass the engine explicitly outside the provider.
 * ------------------------------------------------------------------ */

const subscribeNever = () => () => {};
const serverStatus = (): VoiceStatus => "idle";
const serverZero = () => 0;
const serverNone = () => -1;
const serverFalse = () => false;
const serverTrue = () => true;
const serverDown = (): FollowDirection => "down";

function useEngine(explicit?: VoiceEngine | null): VoiceEngine | null {
  const context = use(VoiceContext);
  return explicit ?? context?.engine ?? null;
}

export function useVoiceStatus(engine?: VoiceEngine | null): VoiceStatus {
  const current = useEngine(engine);
  return useSyncExternalStore(
    current ? current.subscribe : subscribeNever,
    current ? current.getStatus : serverStatus,
    serverStatus,
  );
}

/** Current position in seconds (~15 Hz while playing). */
export function useVoiceTime(engine?: VoiceEngine | null): number {
  const current = useEngine(engine);
  return useSyncExternalStore(
    current ? current.subscribe : subscribeNever,
    current ? current.getTime : serverZero,
    serverZero,
  );
}

export function useVoiceDuration(engine?: VoiceEngine | null): number {
  const current = useEngine(engine);
  return useSyncExternalStore(
    current ? current.subscribe : subscribeNever,
    current ? current.getDuration : serverZero,
    serverZero,
  );
}

/** Index of the phrase being spoken, or -1. */
export function useVoiceActive(engine?: VoiceEngine | null): number {
  const current = useEngine(engine);
  return useSyncExternalStore(
    current ? current.subscribe : subscribeNever,
    current ? current.getActive : serverNone,
    serverNone,
  );
}

export function useVoiceMuted(engine?: VoiceEngine | null): boolean {
  const current = useEngine(engine);
  return useSyncExternalStore(
    current ? current.subscribe : subscribeNever,
    current ? current.isMuted : serverFalse,
    serverFalse,
  );
}

/** Autoplay was refused: the player invites a tap. */
export function useVoiceBlocked(engine?: VoiceEngine | null): boolean {
  const current = useEngine(engine);
  return useSyncExternalStore(
    current ? current.subscribe : subscribeNever,
    current ? current.isBlocked : serverFalse,
    serverFalse,
  );
}

export function useVoiceFollowing(engine?: VoiceEngine | null): boolean {
  const follow = useEngine(engine)?.follow;
  return useSyncExternalStore(
    follow ? follow.subscribe : subscribeNever,
    follow ? follow.isFollowing : serverTrue,
    serverTrue,
  );
}

export function useVoiceFollowHeld(engine?: VoiceEngine | null): boolean {
  const follow = useEngine(engine)?.follow;
  return useSyncExternalStore(
    follow ? follow.subscribe : subscribeNever,
    follow ? follow.isHeld : serverFalse,
    serverFalse,
  );
}

export function useVoiceFollowLost(engine?: VoiceEngine | null): boolean {
  const follow = useEngine(engine)?.follow;
  return useSyncExternalStore(
    follow ? follow.subscribe : subscribeNever,
    follow ? follow.isLost : serverFalse,
    serverFalse,
  );
}

export function useVoiceFollowDirection(engine?: VoiceEngine | null): FollowDirection {
  const follow = useEngine(engine)?.follow;
  return useSyncExternalStore(
    follow ? follow.subscribe : subscribeNever,
    follow ? follow.getDirection : serverDown,
    serverDown,
  );
}

/** `true` from the moment this phrase starts being spoken until the next one does. */
export function useIsVoiceSegmentActive(engine: VoiceEngine, id: number): boolean {
  return useSyncExternalStore(
    engine.subscribe,
    () => engine.getActive() === id,
    serverFalse,
  );
}
