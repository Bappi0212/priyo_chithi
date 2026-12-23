import type { VoiceAlignmentStats } from "./types";

/**
 * Do the subtitles belong to this letter? Judged from both sides of the
 * alignment, so a correct narration of only part of the letter (low letter
 * share, high narration share) keeps its read-along, and a letter shortened
 * after the recording (the reverse) does too. Only a file that matches on
 * neither side is treated as another text.
 *
 * - `"match"`    — the narration reads the letter.
 * - `"partial"`  — it reads only part of the letter; only that part lights up.
 * - `"extra"`    — it also says things the letter doesn't; the highlight waits
 *                  through those parts (on the previous phrase, if any).
 * - `"weak"`     — only some of it lines up on either side; the highlight may stray.
 * - `"mismatch"` — another text: the page plays the voice without highlighting.
 */
export type VoiceFitKind = "match" | "partial" | "extra" | "weak" | "mismatch";

export interface VoiceFit {
  kind: VoiceFitKind;
  /** The page lights phrases (`false` only for `"mismatch"`). */
  highlight: boolean;
}

/** Below this share on both sides, the subtitles are judged to be another text. */
export const VOICE_FIT_MIN = 0.3;
/** A side at or above this share needs no remark. */
export const VOICE_FIT_GOOD = 0.8;
/**
 * Matched words a side needs before its share counts at all: a few common
 * words ("প্রিয়", "শুভ জন্মদিন") shared by a two-line test file, or by a letter
 * that is still only a salutation, prove nothing. When either text is shorter
 * than this, every word of it must match instead.
 */
export const VOICE_FIT_MIN_EVIDENCE = 8;

export function judgeVoiceFit(stats: VoiceAlignmentStats): VoiceFit {
  const evidence = Math.min(VOICE_FIT_MIN_EVIDENCE, stats.letterWords, stats.srtWords);
  const letterShare = stats.exact + stats.fuzzy >= evidence ? stats.matchRatio : 0;
  const narrationShare = stats.srtMatched >= evidence ? stats.srtMatchRatio : 0;
  if (stats.letterWords === 0 || Math.max(letterShare, narrationShare) < VOICE_FIT_MIN) {
    return { kind: "mismatch", highlight: false };
  }
  if (letterShare >= VOICE_FIT_GOOD && narrationShare >= VOICE_FIT_GOOD) return { kind: "match", highlight: true };
  if (narrationShare >= VOICE_FIT_GOOD) return { kind: "partial", highlight: true };
  if (letterShare >= VOICE_FIT_GOOD) return { kind: "extra", highlight: true };
  return { kind: "weak", highlight: true };
}
