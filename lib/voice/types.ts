/**
 * Voiceover narration for birthday wish letters — shared shapes.
 *
 * Pure data, no runtime imports: used by the public page (server render and
 * hydration), the admin studio and Node scripts alike. Times are seconds from
 * the start of the recording (the unit of `HTMLMediaElement.currentTime`).
 */

/** One SubRip cue. */
export interface SrtCue {
  /** Cue number as written in the file, or its 1-based position when missing. */
  index: number;
  /** Seconds. */
  start: number;
  /** Seconds; never earlier than `start`. */
  end: number;
  /** Cue text with formatting tags removed and line breaks folded to single spaces. */
  text: string;
}

/**
 * A phrase of the displayed letter with the time range in which it is spoken.
 * The displayed text is never changed: a segment only points at a slice of it.
 */
export interface VoiceSegment {
  /** Position in reading order (0-based) — also the segment's React key. */
  id: number;
  /** Index into the `blocks` passed to `alignVoice` (see `letterBlocks`: 0 is the salutation). */
  block: number;
  /** UTF-16 offsets into `blocks[block]`: the phrase is `blocks[block].slice(from, to)`. */
  from: number;
  to: number;
  /** Seconds. `start < end`, and `start` never decreases in reading order. */
  start: number;
  end: number;
}

/** Diagnostics for the admin studio and the alignment report. */
export interface VoiceAlignmentStats {
  /** Word tokens in the displayed letter blocks. */
  letterWords: number;
  /** Word tokens in the subtitles. */
  srtWords: number;
  /** Letter words paired with an identical word once both are normalised. */
  exact: number;
  /** Letter words paired with a spelling variant, or joined/split forms ("করে ছিলাম" ↔ "করেছিলাম"). */
  fuzzy: number;
  /** Letter words paired with a different word (e.g. "ইনস্টাগ্রামের" ↔ "Instagramের"). */
  substituted: number;
  /** Letter words inside the narrated range with no spoken counterpart (timing interpolated). */
  letterOnly: number;
  /** Spoken words with no counterpart in the letter. */
  srtOnly: number;
  /**
   * Spoken words paired with a letter word exactly or as a spelling variant (joined and split
   * forms included) — the narration-side counterpart of exact + fuzzy. Substitutions don't count.
   */
  srtMatched: number;
  /** Letter words before the first / after the last narrated word (left untimed). */
  unnarrated: number;
  /**
   * Timed letter words ÷ letter words inside the narrated range (1 = every word has a time).
   * Measures timing completeness inside the range the aligner chose itself — not whether the
   * file matches the letter: an unrelated SRT can still score 1. Use `judgeVoiceFit` for that.
   */
  coverage: number;
  /**
   * (exact + fuzzy) ÷ letterWords — the share of the displayed letter's words that the narration
   * actually speaks; substitutions don't count as evidence. Low for a correct narration of only
   * part of the letter, so judge a file with `judgeVoiceFit`, which weighs both sides.
   */
  matchRatio: number;
  /**
   * srtMatched ÷ srtWords — the share of the narration that reads the letter (low when the
   * narration also says things the letter doesn't).
   */
  srtMatchRatio: number;
}

export interface VoiceAlignment {
  /** Timed phrases in reading order. Text outside every segment is shown, never highlighted. */
  segments: VoiceSegment[];
  /** End of the last cue (seconds) — the duration to show until the audio's metadata loads. */
  duration: number;
  stats: VoiceAlignmentStats;
}
