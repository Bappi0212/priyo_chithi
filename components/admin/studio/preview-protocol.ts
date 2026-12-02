import type { GuestWish, PublicBrand, PublicInvitation } from "@/lib/types";

/**
 * postMessage protocol between the studio and its same-origin preview iframe.
 *
 * preview → studio  { source: PREVIEW_SOURCE, type: "ready" }   (on mount)
 * studio → preview  { source: STUDIO_SOURCE, type: "draft", … } (on ready and
 *                    whenever the draft changes, debounced)
 *
 * Both sides check `event.origin === window.location.origin` and the source
 * tag. The preview never trusts the payload's shape: it runs everything
 * through `normalizeInvitation` / `normalizeWish` before rendering.
 */

export const PREVIEW_SOURCE = "priyochithi-preview";
export const STUDIO_SOURCE = "priyochithi-studio";
export const PREVIEW_PATH = "/admin/preview";

/** Logical viewport of the phone frame (CSS px). */
export const PHONE_SIZE = { width: 390, height: 780 } as const;

export interface PreviewReadyMessage {
  source: typeof PREVIEW_SOURCE;
  type: "ready";
}

export interface StudioDraftMessage {
  source: typeof STUDIO_SOURCE;
  type: "draft";
  invitation: PublicInvitation;
  wishes: GuestWish[];
  brand: PublicBrand;
  /** Start with the envelope already open. */
  skipEnvelope: boolean;
  /** Incremented by "Replay envelope" — a new value remounts the experience. */
  replay: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isPreviewReadyMessage(value: unknown): value is PreviewReadyMessage {
  return isRecord(value) && value.source === PREVIEW_SOURCE && value.type === "ready";
}

/** Only checks the envelope; the payload itself is normalised by the receiver. */
export function isStudioDraftEnvelope(
  value: unknown,
): value is Record<string, unknown> & { source: typeof STUDIO_SOURCE; type: "draft" } {
  return isRecord(value) && value.source === STUDIO_SOURCE && value.type === "draft";
}
