"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { useNow } from "@/lib/hooks/use-now";
import { getAvailability } from "@/lib/invitation";
import { resolveTheme, themeStyle } from "@/lib/themes";
import type { InvitationAvailability } from "@/lib/types";
import { buildShareMessage, buildWhatsAppLink } from "@/lib/whatsapp";
import { getMelodyPreset, useAmbientAudio } from "./audio";
import { Celebration } from "./effects/confetti";
import { EnvelopeIntro } from "./EnvelopeIntro";
import { FloatingControls } from "./FloatingControls";
import { InvitationTemplate } from "./templates";
import type { InvitationExperienceProps } from "./types";
import { UnavailableLetter } from "./UnavailableLetter";
import {
  HERO_DWELL_MS,
  VOICE_AUTOSTART_DELAY_MS,
  VoiceFollow,
  VoiceProvider,
  useVoiceMuted,
  useVoiceSetup,
  useVoiceStatus,
} from "./voice";

type Phase = "closed" | "opening" | "open";

/*
 * Scroll lock while the envelope is on screen. Rendered as a real <style>
 * so it applies from the very first paint of the server HTML. The callback
 * ref switches it off while a client navigation hides this route (React
 * Activity keeps hidden routes in the DOM).
 */
const SCROLL_LOCK_CSS = "html,body{overflow:hidden!important;overscroll-behavior:none}";

/* Without JavaScript: no envelope, a scrollable page, and every entrance element visible. */
const NOSCRIPT_CSS =
  "[data-envelope]{display:none!important}html,body{overflow:auto!important}[data-reveal]{opacity:1!important;transform:none!important}";

function activateWhileVisible(node: HTMLStyleElement | null) {
  if (!node) return;
  node.media = "all";
  return () => {
    node.media = "not all";
  };
}

/** Pause before the first confetti burst so it lands as the letter slides out. */
const CONFETTI_DELAY_MS = 950;

/**
 * The public invitation experience: themed page root, the envelope intro,
 * ambient music, the letter's voiceover (birthday wishes), celebration
 * confetti, floating controls, and the switch to the "unavailable" letter
 * when a link expires while it is open.
 */
export function InvitationExperience({
  invitation,
  wishes,
  brand,
  mode = "live",
  skipEnvelope = false,
  pageUrl: pageUrlProp,
}: InvitationExperienceProps) {
  const preview = mode === "preview";
  const theme = resolveTheme(invitation.theme, invitation.type);
  const hydrated = useHydrated();
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const now = useNow(60_000);

  const [phaseState, setPhase] = useState<Phase>(skipEnvelope ? "open" : "closed");
  const phase: Phase = skipEnvelope ? "open" : phaseState;
  const opened = phase !== "closed";
  const startedRef = useRef(false);
  const contentRef = useRef<HTMLElement>(null);
  const [celebration] = useState(() => new Celebration());

  const musicEnabled = invitation.content.music_enabled;
  const audio = useAmbientAudio({
    enabled: musicEnabled,
    url: invitation.content.music_url,
    preset: getMelodyPreset(invitation.type),
  });
  const { start: startMusic, stop: stopMusic, setDucked: setMusicDucked } = audio;

  // Voiceover (birthday wish letters). Primed inside the envelope tap, started once the letter is out.
  const voice = useVoiceSetup(invitation, preview);
  const { engine: voiceEngine, available: voiceAvailable } = voice;
  const voiceStatus = useVoiceStatus(voiceEngine);
  const voiceMuted = useVoiceMuted(voiceEngine);
  const voiceRunning = voiceStatus === "playing" || voiceStatus === "loading";
  const voiceOn = voiceRunning && !voiceMuted;
  const autostartVoice = voiceAvailable && !preview;
  /** Between the envelope tap and the autostart's outcome, the music stays ducked. */
  const [voicePending, setVoicePending] = useState(false);
  const voiceAudible = voiceAvailable && (voiceOn || (voicePending && !voiceMuted));

  // Paused links are known without a clock; expiry is re-checked every minute once hydrated.
  let availability: InvitationAvailability = "live";
  if (!preview) {
    availability =
      now === null ? (invitation.is_active ? "live" : "paused") : getAvailability(invitation, now);
  }
  const live = availability === "live";

  let pageUrl = pageUrlProp ?? "";
  if (!pageUrlProp && hydrated) {
    const { origin, pathname } = window.location;
    if (!preview) pageUrl = `${origin}${pathname}`;
    else if (invitation.slug) pageUrl = `${origin}/${invitation.slug}`;
  }
  const shareHref = pageUrl ? buildWhatsAppLink(buildShareMessage(invitation, pageUrl)) : null;

  const celebrates = invitation.type === "birthday_invite" || invitation.type === "birthday_wish";

  const handleOpen = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    setPhase("opening");
    window.scrollTo(0, 0);
    // Must stay synchronous: browsers only allow audio to start inside the user gesture.
    if (autostartVoice) {
      voiceEngine.prime();
      setVoicePending(true);
      // Music fades in already ducked under the coming voice.
      setMusicDucked(true);
    }
    if (!preview && musicEnabled) startMusic();
    if (celebrates) {
      celebration.fire(theme.confetti, {
        reducedMotion,
        delayMs: reducedMotion ? 0 : CONFETTI_DELAY_MS,
      });
    }
  }, [
    autostartVoice,
    celebrates,
    celebration,
    musicEnabled,
    preview,
    reducedMotion,
    setMusicDucked,
    startMusic,
    theme.confetti,
    voiceEngine,
  ]);

  const handleOpened = useCallback(() => {
    setPhase("open");
    contentRef.current?.focus({ preventScroll: true });
    if (!autostartVoice || !startedRef.current) return;
    // If the browser refuses, the music comes back up and the player invites a tap.
    void voiceEngine
      .autostart({ delayMs: VOICE_AUTOSTART_DELAY_MS, dwellMs: HERO_DWELL_MS })
      .finally(() => setVoicePending(false));
  }, [autostartVoice, voiceEngine]);

  const handleVoiceToggle = useCallback(() => {
    const status = voiceEngine.getStatus();
    const audible = (status === "playing" || status === "loading") && !voiceEngine.isMuted();
    if (audible) {
      voiceEngine.pause();
      return;
    }
    voiceEngine.setMuted(false);
    if (status === "ended") voiceEngine.replay();
    else if (status !== "playing" && status !== "loading") void voiceEngine.play();
  }, [voiceEngine]);

  // The music steps back while the voice speaks, and returns when it stops.
  useEffect(() => {
    setMusicDucked(voiceAudible);
  }, [voiceAudible, setMusicDucked]);

  // Stop any running confetti when the route is hidden or unmounted.
  useEffect(() => () => celebration.stop(), [celebration]);

  // A link that stops being live while open goes quiet.
  useEffect(() => {
    if (!live) {
      stopMusic();
      voiceEngine.pause();
      celebration.stop();
    }
  }, [live, stopMusic, celebration, voiceEngine]);

  if (!live) {
    return <UnavailableLetter reason={availability === "expired" ? "expired" : "paused"} />;
  }

  // Until hydration the envelope overlay covers the page; inert/aria-hidden are only
  // applied with JavaScript running so the page stays usable if scripts never load.
  const concealed = hydrated && !opened;

  return (
    <div
      lang="bn"
      data-theme={theme.id}
      data-tone={theme.tone}
      data-opened={opened ? "" : undefined}
      style={themeStyle(theme)}
      className="relative min-h-dvh bg-inv-base font-sans text-inv-ink"
    >
      {phase !== "open" && (
        <style ref={activateWhileVisible} data-scroll-lock="">
          {SCROLL_LOCK_CSS}
        </style>
      )}
      <noscript>
        <style>{NOSCRIPT_CSS}</style>
      </noscript>

      <VoiceProvider value={voice}>
        <main
          ref={contentRef}
          id="invitation-content"
          tabIndex={-1}
          inert={concealed}
          aria-hidden={concealed || undefined}
          className="outline-none"
        >
          <InvitationTemplate
            invitation={invitation}
            theme={theme}
            wishes={wishes}
            brand={brand}
            mode={mode}
            opened={opened}
            pageUrl={pageUrl}
          />
        </main>

        {phase !== "open" && (
          <EnvelopeIntro
            invitation={invitation}
            theme={theme}
            onOpen={handleOpen}
            onOpened={handleOpened}
            reducedMotion={reducedMotion}
          />
        )}

        {voiceAvailable && voice.alignment ? (
          <VoiceFollow
            enabled={phase === "open"}
            reducedMotion={reducedMotion}
            clearance={audio.available || shareHref ? "narrow" : "wide"}
          />
        ) : null}

        <FloatingControls
          visible={phase === "open"}
          tone={theme.tone}
          voice={
            voiceAvailable
              ? {
                  on: voiceOn,
                  speaking: voiceStatus === "playing" && !voiceMuted,
                  loading: voiceStatus === "loading",
                  onToggle: handleVoiceToggle,
                }
              : null
          }
          music={audio.available ? { playing: audio.playing, onToggle: audio.toggle } : null}
          shareHref={shareHref}
          reducedMotion={reducedMotion}
        />
      </VoiceProvider>
    </div>
  );
}

export default InvitationExperience;
