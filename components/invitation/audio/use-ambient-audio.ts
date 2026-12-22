"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { safeHttpUrl } from "@/lib/utils";
import { AmbientEngine, isAudioSupported, isSynthSupported } from "./engine";
import type { MelodyPreset } from "./melodies";

export interface UseAmbientAudioOptions {
  /** Music is switched on for this invitation (`content.music_enabled`). */
  enabled: boolean;
  /** Optional custom audio URL; anything that fails `safeHttpUrl` uses the synthesiser. */
  url?: string | null;
  /** Synthesiser arrangement. */
  preset: MelodyPreset;
}

export interface AmbientAudio {
  playing: boolean;
  /** Whether a music control should be offered at all. */
  available: boolean;
  /** Call synchronously inside a user gesture. */
  start: () => void;
  stop: () => void;
  toggle: () => void;
  /**
   * Lower the music to 10% while a voiceover speaks, or bring it back. Works
   * whether or not music is playing (a later `start` fades in ducked) and
   * never changes `playing`.
   */
  setDucked: (ducked: boolean) => void;
}

const subscribeNever = () => () => {};

/**
 * Ambient background music for an invitation page.
 *
 * Starts only from a user gesture, pauses while the tab is hidden (and
 * resumes if it was playing), and releases the audio context whenever the
 * component is unmounted or hidden by a client navigation.
 */
export function useAmbientAudio({ enabled, url, preset }: UseAmbientAudioOptions): AmbientAudio {
  const [engine] = useState(() => new AmbientEngine());
  const playing = useSyncExternalStore(engine.subscribe, engine.isPlaying, () => false);
  const safeUrl = safeHttpUrl(url);
  const supported = useSyncExternalStore(
    subscribeNever,
    safeUrl ? isAudioSupported : isSynthSupported,
    () => false,
  );
  const available = enabled && supported;

  useEffect(() => {
    const onVisibility = () => engine.setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      engine.dispose();
    };
  }, [engine]);

  useEffect(() => {
    if (!available) engine.stop();
  }, [available, engine]);

  const start = useCallback(() => {
    if (!available) return;
    engine.start({ url: safeUrl, preset });
  }, [available, engine, preset, safeUrl]);

  const stop = useCallback(() => engine.stop(), [engine]);

  const toggle = useCallback(() => {
    if (!available) return;
    engine.toggle({ url: safeUrl, preset });
  }, [available, engine, preset, safeUrl]);

  const setDucked = useCallback((ducked: boolean) => engine.setDucked(ducked), [engine]);

  return { playing, available, start, stop, toggle, setDucked };
}
