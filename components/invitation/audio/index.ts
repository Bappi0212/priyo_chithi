import type { InvitationType } from "@/lib/types";
import type { MelodyPreset } from "./melodies";

export { useAmbientAudio } from "./use-ambient-audio";
export type { AmbientAudio, UseAmbientAudioOptions } from "./use-ambient-audio";
export { AmbientEngine, isAudioSupported, isSynthSupported } from "./engine";
export type { AmbientSource } from "./engine";
export { getMelody } from "./melodies";
export type { Melody, MelodyNote, MelodyPreset } from "./melodies";

/** The synthesiser arrangement that suits an invitation type. */
export function getMelodyPreset(type: InvitationType): MelodyPreset {
  if (type === "wedding") return "wedding";
  if (type === "birthday_invite") return "birthday";
  return "wish";
}
