export { VoiceEngine } from "./engine";
export type { AutostartOptions, VoiceSource, VoiceStatus } from "./engine";
export { VoiceFollow as VoiceFollowState } from "./follow";
export type { FollowDirection } from "./follow";
export {
  VoiceProvider,
  useVoice,
  useVoiceSetup,
  useVoiceStatus,
  useVoiceTime,
  useVoiceDuration,
  useVoiceActive,
  useVoiceMuted,
  useVoiceBlocked,
  useVoiceFollowing,
  useVoiceFollowHeld,
  useVoiceFollowLost,
  useVoiceFollowDirection,
  useIsVoiceSegmentActive,
} from "./context";
export type { VoiceContextValue } from "./context";
export { VoicePlayerBar, type VoicePlayerBarProps } from "./player-bar";
export { VoicedLetter, type VoicedLetterProps } from "./voiced-letter";
export { VoiceFollow, type VoiceFollowProps } from "./follow-pill";
export { formatVoiceClock, formatVoiceSpoken } from "./format";

/** Pause after the letter has unfolded before the first word is spoken. */
export const VOICE_AUTOSTART_DELAY_MS = 700;
/** After autostart, the first words play over the hero portrait before the page glides to the letter. */
export const HERO_DWELL_MS = 2200;
